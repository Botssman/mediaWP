// MediaItem.jsx
import "./MediaItem.css";

export function MediaItem({ item, selected, view, onToggleSelect }) {
  const isFolder = item.type === "folder"; // или поле в данных

  const classes =
    "media-item" +
    (selected ? " media-item--selected" : "") +
    (isFolder ? " media-item--folder" : "");

  return (
    <div className={classes}>
      <button
        type="button"
        className="media-item__check"
        onClick={onToggleSelect}
      >
        {/* чекбокс, галочка из макета */}
      </button>

      <div className="media-item__actions">
        <button type="button" className="media-item__act">
          {/* иконка превью / лупа */}
        </button>
        <button type="button" className="media-item__act media-item__act--del">
          {/* иконка корзины */}
        </button>
      </div>

      <div className="media-item__thumb">
        {isFolder ? (
          <div className="file-thumb file-thumb--folder">
            {/* иконка папки + текст */}
          </div>
        ) : item.kind === "image" ? (
          <img src={item.url} alt={item.name} />
        ) : (
          <div className={getFileThumbClass(item)}>
            {/* иконка pdf / doc / xls / video и т.д. */}
          </div>
        )}
      </div>

      <div className="media-item__info">
        <div className="media-item__name">{item.name}</div>
        <div className="media-item__meta">
          <span>{item.ext.toUpperCase()}</span>
          <span>{item.sizeHuman}</span>
          <span>{item.dateHuman}</span>
        </div>
      </div>
    </div>
  );
}

function getFileThumbClass(item) {
  const ext = (item.ext || "").toLowerCase();
  if (ext === "pdf") return "file-thumb file-thumb--pdf";
  if (["doc", "docx"].includes(ext)) return "file-thumb file-thumb--word";
  if (["xls", "xlsx"].includes(ext)) return "file-thumb file-thumb--excel";
  if (["ppt", "pptx"].includes(ext)) return "file-thumb file-thumb--powerpoint";
  if (["mp4", "mov"].includes(ext)) return "file-thumb file-thumb--video";
  if (["mp3", "wav"].includes(ext)) return "file-thumb file-thumb--audio";
  if (["zip", "rar", "7z"].includes(ext))
    return "file-thumb file-thumb--archive";
  return "file-thumb file-thumb--other";
}
