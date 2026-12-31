import { useState } from "react";
import { PiArrowsClockwiseBold, PiMinusBold, PiPencilSimpleBold, PiPlusBold, PiUsersThreeBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import useClassList, { parseNames } from "../hooks/useClassList";
import ClassListBar from "../components/ClassListBar";
import Countdown, { Duration, useSeconds } from "../components/space/Countdown";
import { serverNow, useShare } from "../pair";

// Card colors, cycled: [background, heading text].
const colors = [
  ["rgb(var(--brand-100))", "rgb(var(--brand-900))"],
  ["#fff3cd", "#5c4300"],
  ["#e0ecff", "#1e3a8a"],
  ["#fde2e4", "#831843"],
  ["#ede4ff", "#4c1d95"],
  ["#ffe7d1", "#7c2d12"],
];

const shuffle = (items) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// Dealt out like cards, so group sizes never differ by more than one
// (no lonely group of one left over at the end).
const makeGroups = (names, mode, amount) => {
  const groupCount = mode === "count"
    ? Math.min(amount, names.length)
    : Math.max(1, Math.ceil(names.length / amount));
  const groups = Array.from({ length: groupCount }, () => []);
  shuffle(names).forEach((name, index) => groups[index % groupCount].push(name));
  return groups;
};

export default function GroupMaker() {
  const { t } = useI18n();
  const [list, setList] = useClassList();
  useShare("tool:list", { list }, { list: setList });
  const names = parseNames(list);
  const [editing, setEditing] = useState(() => !names.length);
  const [mode, setMode] = useState("count");
  const [amount, setAmount] = useState(4);
  const [groups, setGroups] = useState(null);
  // The groups are made at once and shared; every device shows them when the countdown ends.
  const [seconds, setSeconds] = useState(3);
  const [ends, setEnds] = useState(null);
  useShare("tool:groups", { editing, mode, amount, groups, seconds, ends }, { editing: setEditing, mode: setMode, amount: setAmount, groups: setGroups, seconds: setSeconds, ends: setEnds });
  const now = serverNow();
  const counting = Boolean(groups && ends && now < ends);
  useSeconds(counting, ends, serverNow);

  const max = mode === "count" ? Math.max(2, names.length) : Math.max(1, names.length - 1);
  const min = mode === "count" ? 2 : 1;
  const value = Math.min(Math.max(amount, min), max);
  const build = () => {
    setGroups(makeGroups(names, mode, value));
    setEnds(serverNow() + seconds * 1000);
  };

  if (editing || !names.length) {
    return (
      <form className="tool-stack" onSubmit={(event) => {
        event.preventDefault();
        if (names.length) {
          setEditing(false);
          setGroups(null);
        }
      }}>
        <label className="tool-stack">
          <span className="flex items-baseline justify-between gap-2">
            <span className="field-label">{t("names.label")}</span>
            <span className="text-sm tabular-nums text-slate-500">{names.length === 1 ? t("names.countOne") : t("names.count", { n: names.length })}</span>
          </span>
          <textarea className="tool-input w-full resize-y leading-relaxed" rows={7} autoFocus placeholder={t("names.placeholder")}
            value={list} onChange={(event) => setList(event.target.value)} />
        </label>
        <ClassListBar />
        <p className="text-sm text-slate-500">{t("groups.shared")}</p>
        <button className="primary-button" disabled={names.length < 2}>{t("groups.continue")}</button>
      </form>
    );
  }

  const settings = (
    <div className="tool-stack">
      <fieldset className="segmented">
        <legend className="sr-only">{t("groups.how")}</legend>
        {["count", "size"].map((id) => (
          <label key={id}>
            <input type="radio" name="group-mode" className="peer sr-only" checked={mode === id}
              onChange={() => { setMode(id); setAmount(id === "count" ? 4 : 3); setGroups(null); }} />
            <span className="segmented-option">{t(`groups.by.${id}`)}</span>
          </label>
        ))}
      </fieldset>
      <div className="flex items-center justify-center gap-2">
        <button type="button" className="secondary-button px-3" aria-label={t("groups.less")} disabled={value <= min}
          onClick={() => { setAmount(value - 1); setGroups(null); }}>
          <PiMinusBold aria-hidden="true" />
        </button>
        <output className="min-w-[9rem] text-center text-lg font-semibold tabular-nums" aria-live="polite">
          {t(mode === "count" ? "groups.nGroups" : "groups.nPerGroup", { n: value })}
        </output>
        <button type="button" className="secondary-button px-3" aria-label={t("groups.more")} disabled={value >= max}
          onClick={() => { setAmount(value + 1); setGroups(null); }}>
          <PiPlusBold aria-hidden="true" />
        </button>
      </div>
      <Duration seconds={seconds} min={0} onChange={setSeconds} />
    </div>
  );

  return (
    <div className="tool-stack" data-counting={counting}>
      {!groups && settings}
      {counting && <div className="countdown-stage"><Countdown key={ends} at={ends - seconds * 1000} ends={ends} now={now} /></div>}
      {groups && !counting && (
        <ol className="group-grid" aria-label={t("groups.result")}>
          {groups.map((members, index) => {
            const [background, heading] = colors[index % colors.length];
            return (
              <li key={index} className="group-card" style={{ backgroundColor: background }}>
                <h3 style={{ color: heading }}>
                  {t("groups.groupN", { n: index + 1 })}
                  <span className="font-medium opacity-70"> · {members.length}</span>
                </h3>
                <ul>
                  {members.map((name, member) => <li key={member}>{name}</li>)}
                </ul>
              </li>
            );
          })}
        </ol>
      )}
      <div className="tool-actions">
        <button className="primary-button" disabled={counting} onClick={build}>
          {groups ? <PiArrowsClockwiseBold aria-hidden="true" /> : <PiUsersThreeBold aria-hidden="true" />}
          {groups ? t("groups.reshuffle") : t("groups.make")}
        </button>
        {groups && (
          <button className="secondary-button" disabled={counting} onClick={() => setGroups(null)}>{t("groups.settings")}</button>
        )}
        <button className="secondary-button px-3" title={t("names.edit")} aria-label={t("names.edit")} disabled={counting}
          onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
