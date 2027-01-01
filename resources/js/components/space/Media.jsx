import PropTypes from "prop-types";
import useBoardWidget, { useReport } from "../../hooks/useBoardWidget";
import { useState } from "react";
import WidgetHandles from "./WidgetHandles";
import { useI18n } from "../../i18n";

// Pictures the teacher adds to the board. The board owns the list (so it can be
// saved); this only renders the file picker and the pictures themselves.
const Media = ({ inputRef, images, onAdd, onChange, onDelete }) => (
  <div>
    <input
      type="file"
      accept="image/*"
      ref={inputRef}
      hidden
      onChange={(event) => {
        const file = event.target.files[0];
        event.target.value = "";
        if (file && file.type.startsWith("image/")) onAdd(file);
      }}
    />
    {images.map((image) => (
      <DraggableResizableImage
        key={`${image.id}-${image.rev ?? 0}`}
        src={image.url}
        initialPosition={{ x: image.x, y: image.y }}
        initialSize={image.size}
        onChange={(state) => onChange(image.id, state)}
        onDelete={() => onDelete(image.id)}
      />
    ))}
  </div>
);

const DraggableResizableImage = ({ src, initialPosition, initialSize, onChange, onDelete }) => {
  const { t } = useI18n();
  const [size, setSize] = useState(initialSize);
  const { position, selected, widgetProps, startResize } = useBoardWidget(initialPosition, (width) => {
    setSize(Math.max(64, width));
  });

  useReport({ x: position.x, y: position.y, size }, onChange);

  return (
    <div
      {...widgetProps}
      data-layer="pictures"
      className="board-widget z-[3]"
      data-selected={selected}
      style={{ left: position.x, top: position.y, width: size }}
    >
      <img draggable={false} src={src} alt={t("widget.imageAlt")} className="block w-full rounded-xl shadow-md" />
      {selected && <WidgetHandles label={t("widget.image")} onDelete={onDelete} startResize={startResize} />}
    </div>
  );
};

Media.propTypes = {
  inputRef: PropTypes.object.isRequired,
  images: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.number.isRequired,
    url: PropTypes.string.isRequired,
    x: PropTypes.number.isRequired,
    y: PropTypes.number.isRequired,
    size: PropTypes.number.isRequired,
  })).isRequired,
  onAdd: PropTypes.func.isRequired,
  onChange: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

DraggableResizableImage.propTypes = {
  src: PropTypes.string.isRequired,
  initialPosition: PropTypes.object.isRequired,
  initialSize: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

export default Media;
