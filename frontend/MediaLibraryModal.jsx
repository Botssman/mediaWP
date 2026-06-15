// src/pages/media/MediaLibraryModal.jsx
import "./MediaLibraryModal.css";
import { MediaLibraryEmbedded } from "./MediaLibraryEmbedded.jsx";

export function MediaLibraryModal({
  mode = "image", // "image" | "all"
  onSelect, // (file) => void
  onClose, // () => void
}) {
  const handleOverlayClick = (e) => {
    if (e.target.classList.contains("media-modal-overlay")) {
      onClose?.();
    }
  };

  const handleSelect = (file) => {
    if (onSelect) {
      onSelect(file);
    }
    onClose?.();
  };

  return (
    <div className="media-modal-overlay" onClick={handleOverlayClick}>
      <div className="media-modal">
        <div className="media-modal__header">
          <h2 className="media-modal__title">Медиабиблиотека</h2>
          <button
            type="button"
            className="media-modal__close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="media-modal__body">
          <MediaLibraryEmbedded mode={mode} onSelect={handleSelect} />
        </div>
      </div>
    </div>
  );
}
