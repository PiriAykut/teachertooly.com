import { strFromU8, unzipSync } from "fflate";

// Reads PowerPoint, Word and Excel files (zips of XML) into plain objects for showing.
// Text, pictures, tables and the main layout; not animations, charts, SmartArt or effects.
// The result is drawn with React elements: nothing from a file becomes markup or code.

const PICTURES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", webp: "image/webp", svg: "image/svg+xml" };
const MAX_PART = 30 * 1024 * 1024;
const MAX_ALL = 150 * 1024 * 1024;

function open(bytes) {
  let total = 0;
  const files = unzipSync(bytes, {
    filter: (file) => {
      if (file.originalSize > MAX_PART || !/\.(xml|rels|png|jpe?g|gif|bmp|webp|svg)$/i.test(file.name)) return false;
      total += file.originalSize;
      return total <= MAX_ALL;
    },
  });
  const parsed = new Map();
  const xml = (path) => {
    if (!parsed.has(path)) parsed.set(path, files[path] ? new DOMParser().parseFromString(strFromU8(files[path]), "application/xml").documentElement : null);
    return parsed.get(path);
  };
  // "id → path" of what a part links to, with the kind of each link.
  const links = (path) => {
    const cut = path.lastIndexOf("/") + 1;
    const found = xml(`${path.slice(0, cut)}_rels/${path.slice(cut)}.rels`);
    return new Map(kids(found, "Relationship").map((item) => {
      const parts = `${item.getAttribute("Target").startsWith("/") ? "" : path.slice(0, cut)}${item.getAttribute("Target")}`.split("/");
      const flat = [];
      for (const part of parts) {
        if (part === "..") flat.pop();
        else if (part && part !== ".") flat.push(part);
      }
      return [item.getAttribute("Id"), { path: flat.join("/"), kind: item.getAttribute("Type").split("/").pop() }];
    }));
  };
  const urls = new Map();
  const picture = (path) => {
    const type = PICTURES[path?.split(".").pop()?.toLowerCase()];
    if (!type || !files[path]) return null;
    if (!urls.has(path)) urls.set(path, URL.createObjectURL(new Blob([files[path]], { type })));
    return urls.get(path);
  };
  return { xml, links, picture, done: () => urls.forEach((url) => URL.revokeObjectURL(url)) };
}

// Elements are found by their local name, whatever prefix the file uses.
const kids = (node, name) => (node ? [...node.children].filter((child) => !name || child.localName === name) : []);
const kid = (node, ...path) => path.reduce((at, name) => (at ? kids(at, name)[0] ?? null : null), node);
const deep = (node, name) => (node ? [...node.getElementsByTagNameNS("*", name)] : []);
// An attribute by its local name ("r:embed" → "embed"), or by its full name.
const attr = (node, name) => {
  if (!node) return null;
  if (node.hasAttribute(name)) return node.getAttribute(name);
  return [...node.attributes].find((a) => a.localName === name && a.prefix)?.value ?? null;
};
const linkId = (node, name) => (node ? [...node.attributes].find((a) => a.localName === name && a.prefix)?.value ?? null : null);

// --- PowerPoint -------------------------------------------------------

const EMU = 9525; // per pixel
const px = (value) => Number(value ?? 0) / EMU;

function colorOf(node, theme) {
  const choice = kids(node).find((child) => ["srgbClr", "schemeClr", "sysClr", "prstClr"].includes(child.localName));
  if (!choice) return null;
  let hex = null;
  if (choice.localName === "srgbClr") hex = attr(choice, "val");
  else if (choice.localName === "sysClr") hex = attr(choice, "lastClr");
  else if (choice.localName === "prstClr") return attr(choice, "val");
  else {
    const name = attr(choice, "val");
    hex = theme[{ bg1: "lt1", tx1: "dk1", bg2: "lt2", tx2: "dk2" }[name] ?? name];
  }
  if (!/^[0-9a-f]{6}$/i.test(hex ?? "")) return null;
  // Lighter and darker versions of a theme colour.
  const mod = Number(attr(kid(choice, "lumMod"), "val") ?? 100000) / 100000;
  const off = Number(attr(kid(choice, "lumOff"), "val") ?? 0) / 100000;
  const channels = [0, 2, 4].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * mod + 255 * off))));
  return `rgb(${channels.join(",")})`;
}

const frame = (xfrm) => {
  const off = kid(xfrm, "off");
  const ext = kid(xfrm, "ext");
  return off && ext ? { x: px(attr(off, "x")), y: px(attr(off, "y")), w: px(attr(ext, "cx")), h: px(attr(ext, "cy")), turn: Number(attr(xfrm, "rot") ?? 0) / 60000 } : null;
};

const placeholder = (shape) => {
  const found = deep(kids(shape).find((child) => child.localName.startsWith("nv")) ?? null, "ph")[0];
  return found ? { type: attr(found, "type") ?? "body", idx: attr(found, "idx") } : null;
};
const sameKind = (type) => (type === "ctrTitle" ? "title" : type === "subTitle" || type === "obj" ? "body" : type);

// The shape of a layout or master that this placeholder takes its place and style from.
function parentOf(tree, ph) {
  const all = deep(tree, "sp").map((shape) => ({ shape, ph: placeholder(shape) })).filter((item) => item.ph);
  return (all.find((item) => ph.idx !== null && item.ph.idx === ph.idx) ?? all.find((item) => sameKind(item.ph.type) === sameKind(ph.type)))?.shape ?? null;
}

// Paragraph and letter settings for a level, from the nearest source that says.
function levelStyle(sources, level) {
  const style = {};
  for (const source of sources) {
    const para = kid(source, `lvl${level + 1}pPr`);
    if (!para) continue;
    const letters = kid(para, "defRPr");
    style.align ??= attr(para, "algn");
    style.size ??= attr(letters, "sz");
    style.bold ??= attr(letters, "b");
    style.color ??= kid(letters, "solidFill");
    if (style.bullet === undefined) {
      if (kid(para, "buNone")) style.bullet = null;
      else if (kid(para, "buChar")) style.bullet = attr(kid(para, "buChar"), "char");
      else if (kid(para, "buAutoNum")) style.bullet = "#";
    }
  }
  return style;
}

function textOfShape(body, sources, theme, plain) {
  const scale = Number(attr(kid(body, "bodyPr", "normAutofit"), "fontScale") ?? 100000) / 100000;
  let counter = 0;
  return kids(body, "p").map((p) => {
    const pPr = kid(p, "pPr");
    const level = Number(attr(pPr, "lvl") ?? 0);
    const base = levelStyle([kid(body, "lstStyle"), ...sources], level);
    let bullet = base.bullet ?? null;
    if (kid(pPr, "buNone")) bullet = null;
    else if (kid(pPr, "buChar")) bullet = attr(kid(pPr, "buChar"), "char");
    else if (kid(pPr, "buAutoNum")) bullet = "#";
    const runs = kids(p).filter((node) => ["r", "fld", "br"].includes(node.localName)).map((node) => {
      if (node.localName === "br") return { text: "\n" };
      const rPr = kid(node, "rPr");
      return {
        text: kid(node, "t")?.textContent ?? "",
        size: (Number(attr(rPr, "sz") ?? base.size ?? 1800) / 100) * (4 / 3) * scale,
        bold: (attr(rPr, "b") ?? base.bold) === "1",
        italic: attr(rPr, "i") === "1",
        underline: (attr(rPr, "u") ?? "none") !== "none",
        color: colorOf(kid(rPr, "solidFill") ?? base.color, theme) ?? plain,
      };
    });
    const written = runs.some((run) => run.text.trim());
    if (bullet === "#" && written) bullet = `${++counter}.`;
    return {
      runs, level,
      align: { ctr: "center", r: "right", just: "justify" }[attr(pPr, "algn") ?? base.align] ?? "left",
      bullet: written ? bullet : null,
      size: (Number(attr(kid(p, "endParaRPr"), "sz") ?? base.size ?? 1800) / 100) * (4 / 3) * scale,
      color: colorOf(base.color, theme) ?? plain,
    };
  });
}

function background(tree, links, files, theme) {
  const bg = kid(tree, "cSld", "bg");
  if (!bg) return null;
  const props = kid(bg, "bgPr");
  const blip = kid(props, "blipFill", "blip");
  if (blip) {
    const url = files.picture(links.get(linkId(blip, "embed"))?.path);
    if (url) return { image: url };
  }
  const fill = kid(props, "solidFill") ?? deep(kid(props, "gradFill"), "gs")[0] ?? kid(bg, "bgRef");
  const color = colorOf(fill, theme);
  return color ? { color } : null;
}

function shapesOf(spTree, context, offset, out) {
  const { files, links, layout, master, theme, plain, decoration } = context;
  for (const node of kids(spTree)) {
    if (out.length > 300) return;
    if (node.localName === "AlternateContent") {
      shapesOf(kid(node, "Fallback") ?? kid(node, "Choice"), context, offset, out);
      continue;
    }
    if (!["sp", "pic", "graphicFrame", "grpSp"].includes(node.localName)) continue;
    const ph = placeholder(node);
    // A layout's or master's own placeholders are only patterns, not content.
    if (decoration && ph) continue;
    const place = (found) => (found ? { ...found, x: offset.x + found.x * offset.sx, y: offset.y + found.y * offset.sy, w: found.w * offset.sx, h: found.h * offset.sy } : null);

    if (node.localName === "grpSp") {
      const xfrm = kid(node, "grpSpPr", "xfrm");
      const own = frame(xfrm);
      const childOff = kid(xfrm, "chOff");
      const childExt = kid(xfrm, "chExt");
      if (!own || !childOff || !childExt) {
        shapesOf(node, context, offset, out);
        continue;
      }
      const outer = place(own);
      const sx = outer.w / (px(attr(childExt, "cx")) || 1);
      const sy = outer.h / (px(attr(childExt, "cy")) || 1);
      shapesOf(node, context, { x: outer.x - px(attr(childOff, "x")) * sx, y: outer.y - px(attr(childOff, "y")) * sy, sx, sy }, out);
      continue;
    }

    const fromLayout = ph ? parentOf(layout, ph) : null;
    const fromMaster = ph ? parentOf(master, ph) : null;
    const at = place(frame(kid(node, node.localName === "graphicFrame" ? "xfrm" : "spPr", ...(node.localName === "graphicFrame" ? [] : ["xfrm"])))
      ?? frame(kid(fromLayout, "spPr", "xfrm")) ?? frame(kid(fromMaster, "spPr", "xfrm")));
    if (!at) continue;

    if (node.localName === "pic") {
      const url = files.picture(links.get(linkId(kid(node, "blipFill", "blip"), "embed"))?.path);
      if (url) out.push({ ...at, image: url });
      continue;
    }
    if (node.localName === "graphicFrame") {
      const table = deep(node, "tbl")[0];
      if (!table) {
        out.push({ ...at, unsupported: true });
        continue;
      }
      const widths = kids(kid(table, "tblGrid"), "gridCol").map((col) => px(attr(col, "w")));
      out.push({
        ...at,
        widths,
        table: kids(table, "tr").map((tr) => kids(tr, "tc").filter((tc) => !attr(tc, "hMerge") && !attr(tc, "vMerge")).map((tc) => ({
          span: Number(attr(tc, "gridSpan") ?? 1),
          rows: Number(attr(tc, "rowSpan") ?? 1),
          fill: colorOf(kid(tc, "tcPr", "solidFill"), theme),
          text: textOfShape(kid(tc, "txBody"), [context.styles.other], theme, plain),
        }))),
      });
      continue;
    }

    const spPr = kid(node, "spPr");
    const fill = kid(spPr, "noFill") ? null : colorOf(kid(spPr, "solidFill") ?? deep(kid(spPr, "gradFill"), "gs")[0], theme)
      ?? (kid(spPr, "solidFill") ? null : colorOf(kid(node, "style", "fillRef"), theme));
    const line = kid(spPr, "ln");
    const stroke = line && !kid(line, "noFill") ? colorOf(kid(line, "solidFill"), theme) : null;
    const picture = files.picture(links.get(linkId(kid(spPr, "blipFill", "blip"), "embed"))?.path);
    const body = kid(node, "txBody");
    const kind = ph ? sameKind(ph.type) : null;
    const styles = [kid(fromLayout, "txBody", "lstStyle"), kid(fromMaster, "txBody", "lstStyle"),
      kind === "title" ? context.styles.title : kind === "body" ? context.styles.body : context.styles.other];
    const light = colorOf(kid(node, "style", "fontRef"), theme);
    const text = body ? textOfShape(body, styles, theme, light ?? plain) : [];
    const written = text.some((p) => p.runs.some((run) => run.text.trim()));
    if (!written && !fill && !stroke && !picture) continue;
    const anchor = attr(kid(body, "bodyPr"), "anchor") ?? attr(kid(fromLayout, "txBody", "bodyPr"), "anchor") ?? attr(kid(fromMaster, "txBody", "bodyPr"), "anchor");
    out.push({
      ...at, fill, stroke, image: picture, text: written ? text : null,
      round: { ellipse: "50%", roundRect: "12px" }[attr(kid(spPr, "prstGeom"), "prst")],
      anchor: { ctr: "center", b: "flex-end" }[anchor] ?? "flex-start",
    });
  }
}

function readSlides(files) {
  const root = "ppt/presentation.xml";
  const presentation = files.xml(root);
  const rels = files.links(root);
  const size = kid(presentation, "sldSz");
  const width = px(attr(size, "cx")) || 960;
  const height = px(attr(size, "cy")) || 540;
  const ids = kids(kid(presentation, "sldIdLst"), "sldId").slice(0, 200);

  const slides = ids.map((item) => {
    const path = rels.get(linkId(item, "id"))?.path;
    const slide = files.xml(path);
    if (!slide) return { shapes: [] };
    const links = files.links(path);
    const layoutPath = [...links.values()].find((link) => link.kind === "slideLayout")?.path;
    const layout = layoutPath ? files.xml(layoutPath) : null;
    const layoutLinks = layoutPath ? files.links(layoutPath) : new Map();
    const masterPath = [...layoutLinks.values()].find((link) => link.kind === "slideMaster")?.path;
    const master = masterPath ? files.xml(masterPath) : null;
    const masterLinks = masterPath ? files.links(masterPath) : new Map();
    const themePath = [...masterLinks.values()].find((link) => link.kind === "theme")?.path;
    const theme = Object.fromEntries(kids(deep(files.xml(themePath), "clrScheme")[0]).map((entry) => {
      const value = entry.firstElementChild;
      return [entry.localName, attr(value, "lastClr") ?? attr(value, "val")];
    }));
    const plain = theme.dk1 ? `#${theme.dk1}` : "#111111";
    const styles = {
      title: kid(master, "txStyles", "titleStyle"),
      body: kid(master, "txStyles", "bodyStyle"),
      other: kid(master, "txStyles", "otherStyle"),
    };
    const shared = { files, layout, master, theme, plain, styles };
    const none = { x: 0, y: 0, sx: 1, sy: 1 };
    const shapes = [];
    if (attr(slide, "showMasterSp") !== "0") {
      if (attr(layout, "showMasterSp") !== "0") shapesOf(kid(master, "cSld", "spTree"), { ...shared, links: masterLinks, decoration: true }, none, shapes);
      shapesOf(kid(layout, "cSld", "spTree"), { ...shared, links: layoutLinks, decoration: true }, none, shapes);
    }
    shapesOf(kid(slide, "cSld", "spTree"), { ...shared, links }, none, shapes);
    return {
      shapes,
      background: background(slide, links, files, theme) ?? background(layout, layoutLinks, files, theme) ?? background(master, masterLinks, files, theme),
    };
  });
  if (!slides.length) throw new Error("bad");
  return { kind: "slides", width, height, slides };
}

// --- Word -------------------------------------------------------------

function readDocument(files) {
  const root = "word/document.xml";
  const body = kid(files.xml(root), "body");
  if (!body) throw new Error("bad");
  const links = files.links(root);

  const headings = new Map();
  for (const style of kids(files.xml("word/styles.xml"), "style")) {
    const name = attr(kid(style, "name"), "val") ?? "";
    const outline = attr(kid(style, "pPr", "outlineLvl"), "val");
    const level = /^title$/i.test(name) ? 1 : Number(name.match(/^heading (\d)/i)?.[1] ?? (outline === null ? 0 : Number(outline) + 1));
    if (level) headings.set(attr(style, "styleId"), Math.min(level, 4));
  }
  const numbering = files.xml("word/numbering.xml");
  const abstracts = new Map(kids(numbering, "abstractNum").map((item) => [attr(item, "abstractNumId"), item]));
  const lists = new Map(kids(numbering, "num").map((item) => [attr(item, "numId"), abstracts.get(attr(kid(item, "abstractNumId"), "val"))]));
  const counters = new Map();
  const on = (node) => Boolean(node) && !["0", "false", "none"].includes(attr(node, "val"));

  const runsOf = (node, out) => {
    for (const child of kids(node)) {
      if (child.localName === "r") {
        const rPr = kid(child, "rPr");
        const size = Number(attr(kid(rPr, "sz"), "val") ?? 0);
        const color = attr(kid(rPr, "color"), "val");
        const style = {
          bold: on(kid(rPr, "b")), italic: on(kid(rPr, "i")), underline: on(kid(rPr, "u")), strike: on(kid(rPr, "strike")),
          size: size ? (size / 2) * (4 / 3) : null,
          color: /^[0-9a-f]{6}$/i.test(color ?? "") ? `#${color}` : null,
          mark: Boolean(kid(rPr, "highlight")),
          up: attr(kid(rPr, "vertAlign"), "val"),
        };
        for (const piece of kids(child)) {
          if (piece.localName === "t") out.push({ ...style, text: piece.textContent });
          else if (piece.localName === "tab") out.push({ ...style, text: "\t" });
          else if (piece.localName === "br" || piece.localName === "cr") out.push({ ...style, text: "\n" });
          else if (piece.localName === "drawing" || piece.localName === "pict" || piece.localName === "AlternateContent") {
            const blip = deep(piece, "blip")[0] ?? deep(piece, "imagedata")[0];
            const url = files.picture(links.get(linkId(blip, "embed") ?? linkId(blip, "id"))?.path);
            if (url) out.push({ image: url, width: px(attr(deep(piece, "extent")[0], "cx")) || null });
          }
        }
      } else if (["hyperlink", "smartTag", "ins", "sdt", "sdtContent", "fldSimple"].includes(child.localName)) runsOf(child, out);
    }
    return out;
  };

  let count = 0;
  const blocks = (node, depth = 0) => kids(node).flatMap((child) => {
    if (count > 4000 || depth > 4) return [];
    if (child.localName === "sdt") return blocks(kid(child, "sdtContent"), depth);
    if (child.localName === "tbl") {
      return [{
        table: kids(child, "tr").map((tr) => kids(tr, "tc").map((tc) => ({
          span: Number(attr(kid(tc, "tcPr", "gridSpan"), "val") ?? 1),
          fill: /^[0-9a-f]{6}$/i.test(attr(kid(tc, "tcPr", "shd"), "fill") ?? "") ? `#${attr(kid(tc, "tcPr", "shd"), "fill")}` : null,
          blocks: blocks(tc, depth + 1),
        }))),
      }];
    }
    if (child.localName !== "p") return [];
    count += 1;
    const pPr = kid(child, "pPr");
    const numId = attr(kid(pPr, "numPr", "numId"), "val");
    let bullet = null;
    let level = 0;
    if (numId && numId !== "0") {
      level = Number(attr(kid(pPr, "numPr", "ilvl"), "val") ?? 0);
      const format = attr(kid(kids(lists.get(numId), "lvl").find((item) => attr(item, "ilvl") === String(level)) ?? null, "numFmt"), "val");
      if (format === "bullet") bullet = level ? "◦" : "•";
      else {
        const counts = counters.get(numId) ?? [];
        counts[level] = (counts[level] ?? 0) + 1;
        counts.length = level + 1;
        counters.set(numId, counts);
        const n = counts[level];
        bullet = /letter/i.test(format ?? "") ? `${String.fromCharCode((format === "upperLetter" ? 65 : 97) + ((n - 1) % 26))})` : `${n}.`;
      }
    }
    return [{
      runs: runsOf(child, []),
      heading: headings.get(attr(kid(pPr, "pStyle"), "val")) ?? 0,
      align: { center: "center", right: "right", end: "right", both: "justify" }[attr(kid(pPr, "jc"), "val")] ?? null,
      bullet, level,
    }];
  });
  return { kind: "doc", blocks: blocks(body) };
}

// --- Excel ------------------------------------------------------------

const MAX_ROWS = 500;
const MAX_COLS = 52;
const column = (ref) => [...(ref.match(/^[A-Z]+/)?.[0] ?? "A")].reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0) - 1;

function readSheets(files) {
  const root = "xl/workbook.xml";
  const workbook = files.xml(root);
  const links = files.links(root);
  const joined = (node) => deep(node, "t").filter((t) => t.parentNode.localName !== "rPh").map((t) => t.textContent).join("");
  const shared = kids(files.xml("xl/sharedStrings.xml"), "si").map(joined);

  const styles = files.xml("xl/styles.xml");
  const custom = new Map(kids(kid(styles, "numFmts"), "numFmt").map((item) => [attr(item, "numFmtId"), attr(item, "formatCode") ?? ""]));
  const formats = kids(kid(styles, "cellXfs"), "xf").map((xf) => {
    const id = Number(attr(xf, "numFmtId") ?? 0);
    const written = (custom.get(String(id)) ?? "").split(";")[0];
    const code = written.replace(/"[^"]*"|\[[^\]]*\]|\\./g, "");
    const date = (id >= 14 && id <= 17) || id === 22 || /[yd]/i.test(code);
    const time = !date && ((id >= 18 && id <= 21) || /h|ss/i.test(code));
    const percent = id === 9 || id === 10 || code.includes("%");
    const places = id === 2 || id === 4 || id === 10 ? 2 : code.match(/\.(0+)/)?.[1].length ?? (percent || id === 1 || id === 3 || /[0#]/.test(code) ? 0 : undefined);
    const group = id === 3 || id === 4 || /[#0],[#0]/.test(code);
    const digits = Math.min(21, code.trim().match(/^0{2,}$/)?.[0].length ?? 1);
    // A money sign or unit written in the format: "₺", [$€-2] …
    const unit = written.match(/\[\$([^\]-]+)|"([^"]*)"|([$€£¥₺])/);
    const sign = (unit?.[1] ?? unit?.[2] ?? unit?.[3] ?? "").trim();
    const before = Boolean(sign) && unit.index < written.search(/[0#]/);
    return { date, time, clock: date && (id === 22 || /h/i.test(code)), percent, places, group, digits, sign, before };
  });
  const language = document.documentElement.lang || undefined;
  const shown = (value, style) => {
    const n = Number(value);
    if (value === "" || !Number.isFinite(n)) return value;
    const format = formats[style] ?? {};
    // Excel counts days from the end of 1899.
    if (format.date) {
      const day = new Date(Math.round((n - 25569) * 864e5));
      return format.clock ? day.toLocaleString(language, { timeZone: "UTC", dateStyle: "short", timeStyle: "short" }) : day.toLocaleDateString(language, { timeZone: "UTC" });
    }
    if (format.time) return new Date(Math.round(n * 864e5)).toLocaleTimeString(language, { timeZone: "UTC", hour: "2-digit", minute: "2-digit" });
    const options = format.places === undefined ? { maximumFractionDigits: 6 } : { minimumFractionDigits: format.places, maximumFractionDigits: format.places };
    const text = new Intl.NumberFormat(language, { ...options, useGrouping: Boolean(format.group), minimumIntegerDigits: format.digits ?? 1, ...(format.percent ? { style: "percent" } : {}) }).format(n);
    if (!format.sign) return text;
    return format.before ? `${format.sign}${text}` : `${text} ${format.sign}`;
  };

  const sheets = kids(kid(workbook, "sheets"), "sheet").filter((sheet) => !attr(sheet, "state") || attr(sheet, "state") === "visible").slice(0, 30).map((sheet) => {
    const page = files.xml(links.get(linkId(sheet, "id"))?.path);
    const rows = [];
    let width = 0;
    let cut = false;
    for (const row of kids(kid(page, "sheetData"), "row")) {
      const at = Number(attr(row, "r") ?? rows.length + 1) - 1;
      if (at >= MAX_ROWS) {
        cut = true;
        break;
      }
      const cells = [];
      kids(row, "c").forEach((cell, position) => {
        const index = attr(cell, "r") ? column(attr(cell, "r")) : position;
        if (index >= MAX_COLS) return;
        const type = attr(cell, "t");
        const value = kid(cell, "v")?.textContent ?? "";
        let text;
        if (type === "s") text = shared[Number(value)] ?? "";
        else if (type === "inlineStr") text = joined(cell);
        else if (type === "b") text = value === "1" ? "✓" : "✗";
        else if (type === "str" || type === "e") text = value;
        else text = shown(value, Number(attr(cell, "s") ?? 0));
        cells[index] = { text, number: !type || type === "n" };
        if (text !== "") width = Math.max(width, index + 1);
      });
      rows[at] = cells;
    }
    // Joined cells: the first one spans, the others are left out.
    const spans = {};
    const hidden = new Set();
    for (const merge of kids(kid(page, "mergeCells"), "mergeCell")) {
      const [from, to] = (attr(merge, "ref") ?? "").split(":");
      if (!to) continue;
      const [r1, c1, r2, c2] = [Number(from.match(/\d+/)) - 1, column(from), Math.min(Number(to.match(/\d+/)) - 1, MAX_ROWS - 1), Math.min(column(to), MAX_COLS - 1)];
      if (r1 >= MAX_ROWS || c1 >= MAX_COLS) continue;
      spans[`${r1}:${c1}`] = { rowSpan: r2 - r1 + 1, colSpan: c2 - c1 + 1 };
      width = Math.max(width, c2 + 1);
      for (let r = r1; r <= r2; r += 1) for (let c = c1; c <= c2; c += 1) if (r !== r1 || c !== c1) hidden.add(`${r}:${c}`);
    }
    const widths = [];
    for (const col of kids(kid(page, "cols"), "col")) {
      for (let c = Number(attr(col, "min")) - 1; c < Math.min(Number(attr(col, "max")), MAX_COLS); c += 1) widths[c] = Math.min(60, Number(attr(col, "width")) || 9);
    }
    return { name: attr(sheet, "name") ?? "", rows: Array.from({ length: rows.length }, (_, i) => rows[i] ?? []), width, widths, spans, hidden, cut };
  });
  if (!sheets.length) throw new Error("bad");
  return { kind: "sheets", sheets, max: MAX_ROWS };
}

const wrapped = (bytes) => {
  const name = "EncryptedPackage";
  for (let i = bytes.indexOf(69); i >= 0; i = bytes.indexOf(69, i + 1)) {
    if ([...name].every((letter, at) => bytes[i + at * 2] === letter.charCodeAt(0) && bytes[i + at * 2 + 1] === 0)) return true;
  }
  return false;
};

// Throws "locked" for a password, "old" for the pre-2007 formats and "bad" for anything else that cannot be read.
// `done()` of the result frees its pictures.
export function readOffice(bytes) {
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error(wrapped(bytes) ? "locked" : "old");
  let files;
  try {
    files = open(bytes);
    const read = files.xml("ppt/presentation.xml") ? readSlides : files.xml("word/document.xml") ? readDocument : files.xml("xl/workbook.xml") ? readSheets : null;
    if (!read) throw new Error("bad");
    return { ...read(files), done: files.done };
  } catch {
    files?.done();
    throw new Error("bad");
  }
}
