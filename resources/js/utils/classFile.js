// Students from an Excel (.xlsx) or CSV file, read here in the browser: the file itself is
// never sent anywhere. Each student becomes one line, "number name" when the file has school
// numbers, otherwise just the name.

const MAX_BYTES = 5 * 1024 * 1024;

const fold = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ı/g, "i").replace(/[._:]/g, " ").replace(/\s+/g, " ").trim();

// Column titles, folded. "Sıra no" is only the row's place in the list, never the school number.
const TITLES = {
  order: /^(s|sira)( no| numarasi)?$|^#$|^no sira$/,
  number: /^((okul|ogrenci) ?)?(no|numara|numarasi|nu)$|^(school|student|roll)? ?(no|number|id)$/,
  full: /^(ogrenci(nin)? )?(adi? ?(ve )?soyadi?|isim( soyisim)?)$|^(full |student |student's )?name$|^ogrenci$|^nombre completo$/,
  first: /^(ogrenci )?(adi?)$|^first ?name$|^nombre$|^vorname$|^prenom$/,
  last: /^(ogrenci )?soyadi?$|^(last|sur) ?name$|^apellidos?$|^nachname$|^nom$/,
};

const kindOf = (cell) => Object.keys(TITLES).find((kind) => TITLES[kind].test(fold(cell)));

// The title row, looked for near the top (school lists often start with the school's name).
function findHeader(rows) {
  for (let at = 0; at < Math.min(rows.length, 15); at += 1) {
    const columns = {};
    rows[at].forEach((cell, index) => {
      const kind = kindOf(cell);
      if (kind && columns[kind] === undefined) columns[kind] = index;
    });
    if (columns.full !== undefined || columns.first !== undefined) return { at, columns };
  }
  return null;
}

const isNumber = (cell) => /^\d{1,12}$/.test(cell);
const isName = (cell) => /\p{L}/u.test(cell);

// Without titles: letters are the name, and a column of digits that is not just 1, 2, 3…
// is the school number.
function guessColumns(rows) {
  const width = Math.max(...rows.map((row) => row.length));
  const columns = { names: [] };
  for (let index = 0; index < width; index += 1) {
    const cells = rows.map((row) => row[index] ?? "").filter(Boolean);
    if (!cells.length) continue;
    if (cells.every(isNumber)) {
      const counting = cells.every((cell, i) => Number(cell) === i + 1);
      if (!counting && columns.number === undefined) columns.number = index;
    } else if (cells.filter(isName).length >= cells.length / 2) columns.names.push(index);
  }
  return columns;
}

export function studentsFrom(table) {
  const rows = table.map((row) => Array.from(row, (cell) => String(cell ?? "").replace(/\s+/g, " ").trim())).filter((row) => row.some(Boolean));
  if (!rows.length) return [];
  const header = findHeader(rows);
  const body = header ? rows.slice(header.at + 1) : rows;
  if (!body.length) return [];
  const columns = header ? header.columns : guessColumns(body);
  const nameColumns = header
    ? (columns.full !== undefined ? [columns.full] : [columns.first, columns.last].filter((index) => index !== undefined))
    : columns.names;
  return body.map((row) => {
    const name = nameColumns.map((index) => row[index] ?? "").filter(isName).join(" ");
    const number = columns.number === undefined ? "" : (row[columns.number] ?? "").replace(/\.0+$/, "");
    if (!name) return "";
    return (isNumber(number) ? `${number} ${name}` : name).slice(0, 120);
  }).filter(Boolean);
}

export function csvRows(text) {
  const firstLine = text.slice(0, text.indexOf("\n") + 1 || text.length);
  const separator = [";", "\t", ","].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const row = rows.at(-1);
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { row[row.length - 1] += '"'; i += 1; } else if (char === '"') quoted = false;
      else row[row.length - 1] += char;
    } else if (char === '"') quoted = true;
    else if (char === separator) row.push("");
    else if (char === "\n") rows.push([""]);
    else if (char !== "\r") row[row.length - 1] += char;
  }
  return rows;
}

// Excel in Turkish saves CSV in the Windows code page, not in UTF-8.
function textOf(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1254").decode(bytes);
  }
}

// The first sheet of an .xlsx file (a zip of XML files) as rows of texts.
async function xlsxRows(bytes) {
  const { unzipSync, strFromU8 } = await import("fflate");
  const files = unzipSync(bytes, { filter: (file) => /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(file.name) && file.originalSize < 20 * 1024 * 1024 });
  const xml = (name) => (files[name] ? new DOMParser().parseFromString(strFromU8(files[name]), "application/xml") : null);
  const all = (node, tag) => (node ? [...node.getElementsByTagNameNS("*", tag)] : []);

  const sheet = all(xml("xl/workbook.xml"), "sheet")[0];
  const link = sheet?.getAttribute("r:id");
  const target = all(xml("xl/_rels/workbook.xml.rels"), "Relationship").find((item) => item.getAttribute("Id") === link)?.getAttribute("Target");
  const path = target ? (target.startsWith("/") ? target.slice(1) : `xl/${target}`) : "xl/worksheets/sheet1.xml";
  const page = xml(path);
  if (!page) throw new Error("no sheet");

  // A text may be in pieces (bold parts); phonetic guides (rPh) are not part of it.
  const joined = (node) => all(node, "t").filter((t) => t.parentNode.localName !== "rPh").map((t) => t.textContent).join("");
  const shared = all(xml("xl/sharedStrings.xml"), "si").map(joined);
  return all(page, "row").map((row) => {
    const cells = [];
    all(row, "c").forEach((cell, position) => {
      const letters = (cell.getAttribute("r") ?? "").match(/^[A-Z]+/)?.[0];
      const index = letters ? [...letters].reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0) - 1 : position;
      const type = cell.getAttribute("t");
      const value = all(cell, "v")[0]?.textContent ?? "";
      cells[index] = type === "s" ? shared[Number(value)] ?? "" : type === "inlineStr" ? joined(cell) : value;
    });
    return cells;
  });
}

// Gives the students of a file; fails with "old" for the old .xls format and "bad" for a
// file that cannot be read.
export async function readClassFile(file) {
  if (file.size > MAX_BYTES) throw new Error("bad");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const zip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  // The old binary Excel format starts like this.
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error("old");
  try {
    return studentsFrom(zip ? await xlsxRows(bytes) : csvRows(textOf(bytes).replace(/^\uFEFF/, "")));
  } catch {
    throw new Error("bad");
  }
}
