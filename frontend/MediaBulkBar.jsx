// src/pages/media/MediaBulkBar.jsx
import "./MediaLibrary.css";

export function MediaBulkBar({
  visible,
  selectedCount,
  onClearSelection,
  onSelectAll,
  onBulkMove,
  onBulkDelete,
  showApply = false,
  onApply = null,
}) {
  if (!visible) return null;

  return (
    <div className="media-bulk media-bulk--visible">
      <span className="media-bulk__count">
        {selectedCount} элемент{selectedCount === 1 ? "" : "ов"} выбрано
      </span>
      <div className="media-bulk__actions">
        <button className="btn btn-ghost" type="button" onClick={onSelectAll}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            width="1.2rem"
            height="1.2rem"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          Выбрать все
        </button>

        <button className="btn btn-ghost" type="button" onClick={onBulkMove}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            width="1.2rem"
            height="1.2rem"
          >
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
          Переместить
        </button>

        <button className="btn btn-danger" type="button" onClick={onBulkDelete}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            width="1.2rem"
            height="1.2rem"
          >
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          Удалить
        </button>

        <button
          className="btn btn-ghost"
          type="button"
          onClick={onClearSelection}
        >
          Сбросить
        </button>

        {showApply && onApply && (
          <button className="btn btn-primary" type="button" onClick={onApply}>
            Применить
          </button>
        )}
      </div>
    </div>
  );
}
