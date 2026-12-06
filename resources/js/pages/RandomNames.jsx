import { useState } from "react";
import { Wheel } from "react-custom-roulette";
import { PiPencilSimpleBold, PiUserMinusBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import useClassList, { parseNames } from "../hooks/useClassList";
import ClassListBar from "../components/ClassListBar";
import { serverNow, useMirror, useShared } from "../pair";

// Wheel slices follow the color theme: [slice, text].
const paletteOf = (theme) => [
  [theme.main, "#ffffff"],
  [theme.accent, theme.ink],
  [theme.dark, "#ffffff"],
  [theme.scale[100], theme.dark],
  ["#64748b", "#ffffff"],
];

export default function RandomNames() {
  // The class list is remembered on this device, so it is typed once, not every lesson.
  const { t } = useI18n();
  const theme = useTheme();
  const palette = paletteOf(theme);
  const [names, setNames] = useClassList();
  const [editing, setEditing] = useState(() => !names.trim());
  const [spinning, setSpinning] = useState(false);
  const [prizeNumber, setPrizeNumber] = useState(0);
  const [winner, setWinner] = useState("");
  const data = parseNames(names).map((option) => ({ option }));

  useMirror("tool:names", { names, editing }, (shared) => {
    setNames(shared.names);
    setEditing(shared.editing);
  });
  // The wheel stops on the same name everywhere: the device that spins picks it.
  const shareSpin = useShared("tool:spin", (shared) => {
    const drawn = parseNames(shared.names)[shared.prize];
    setPrizeNumber(shared.prize);
    // Opened long after the spin: show the result without spinning again.
    if (serverNow() - shared.at > 5000) {
      setSpinning(false);
      setWinner(drawn ?? "");
    } else {
      setWinner("");
      setSpinning(true);
    }
  });

  // Use a palette length that never puts the same color on both sides of the seam.
  const slices = palette.slice(0, [4, 3, 5].find((size) => data.length % size !== 1) ?? 4);

  if (editing || !data.length) {
    return (
      <form className="tool-stack" onSubmit={(event) => {
        event.preventDefault();
        if (data.length) {
          setPrizeNumber(0);
          setWinner("");
          setEditing(false);
        }
      }}>
        <label className="tool-stack">
          <span className="flex items-baseline justify-between gap-2">
            <span className="field-label">{t("names.label")}</span>
            <span className="text-sm tabular-nums text-slate-500">{data.length === 1 ? t("names.countOne") : t("names.count", { n: data.length })}</span>
          </span>
          <textarea className="tool-input w-full resize-y leading-relaxed" rows={7} autoFocus placeholder={t("names.placeholder")}
            value={names} onChange={(event) => setNames(event.target.value)} />
        </label>
        <ClassListBar />
        <button className="primary-button" disabled={!data.length}>{t("names.showWheel")}</button>
      </form>
    );
  }

  return (
    <div className="tool-stack">
      <div className="name-wheel">
        <Wheel
          mustStartSpinning={spinning}
          prizeNumber={prizeNumber}
          data={data}
          onStopSpinning={() => {
            setSpinning(false);
            setWinner(data[prizeNumber].option);
          }}
          backgroundColors={slices.map(([background]) => background)}
          textColors={slices.map(([, text]) => text)}
          fontFamily="Lexend"
          fontWeight={600}
          outerBorderColor={theme.dark}
          outerBorderWidth={4}
          radiusLineColor="#ffffff"
          radiusLineWidth={2}
          spinDuration={0.45}
        />
      </div>
      {winner && <p className="winner-banner" role="status">{winner}</p>}
      <div className="tool-actions">
        <button className="primary-button" disabled={spinning} onClick={() => {
          const prize = Math.floor(Math.random() * data.length);
          setPrizeNumber(prize);
          setWinner("");
          setSpinning(true);
          shareSpin({ prize, names, at: serverNow() });
        }}>{winner ? t("names.spinAgain") : t("names.spin")}</button>
        {winner && data.length > 1 && (
          <button className="secondary-button px-3" title={t("names.removeWinnerTitle")} aria-label={t("names.removeWinner", { name: winner })}
            onClick={() => {
              const lines = names.split("\n");
              const index = lines.findIndex((line) => line.trim() === winner);
              if (index >= 0) lines.splice(index, 1);
              setNames(lines.join("\n"));
              setPrizeNumber(0);
              setWinner("");
            }}>
            <PiUserMinusBold aria-hidden="true" />
          </button>
        )}
        <button className="secondary-button px-3" disabled={spinning} title={t("names.edit")} aria-label={t("names.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
