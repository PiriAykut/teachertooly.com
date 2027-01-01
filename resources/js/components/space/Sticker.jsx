import PropTypes from "prop-types";
import { useState } from "react";
import useBoardWidget, { useReport } from "../../hooks/useBoardWidget";
import { emojiSrc } from "../../utils/emoji";
import WidgetHandles from "./WidgetHandles";

export default function Sticker({ src, emoji, label, initialPosition, initialSize = 160, onChange, onDelete }) {
  const [size, setSize] = useState(initialSize);
  // If an emoji has no picture, the device's own emoji font draws it instead.
  const [noPicture, setNoPicture] = useState(false);
  const { position, selected, widgetProps, startResize } = useBoardWidget(initialPosition, (width) => {
    setSize(Math.max(64, Math.min(600, width)));
  });

  useReport({ x: position.x, y: position.y, size }, onChange);

  return (
    <div
      {...widgetProps}
      data-layer="pictures"
      className="board-widget z-[5]"
      data-selected={selected}
      style={{ left: position.x, top: position.y, width: size }}
    >
      {emoji && !noPicture ? (
        <img src={emojiSrc(emoji)} alt={label} draggable={false} className="block h-auto w-full drop-shadow-md" onError={() => setNoPicture(true)} />
      ) : emoji ? (
        <span role="img" aria-label={label} className="block text-center leading-none" style={{ fontSize: size * 0.82, lineHeight: `${size}px` }}>{emoji}</span>
      ) : (
        <img src={src} alt={label} draggable={false} className="block h-auto w-full drop-shadow-md" />
      )}
      {selected && <WidgetHandles label={label} onDelete={onDelete} startResize={startResize} />}
    </div>
  );
}

Sticker.propTypes = {
  src: PropTypes.string,
  emoji: PropTypes.string,
  label: PropTypes.string.isRequired,
  initialPosition: PropTypes.shape({ x: PropTypes.number.isRequired, y: PropTypes.number.isRequired }).isRequired,
  initialSize: PropTypes.number,
  onChange: PropTypes.func,
  onDelete: PropTypes.func.isRequired,
};
