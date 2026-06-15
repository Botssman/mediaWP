// src/pages/media/WebpModal.jsx
import React from "react";

export function WebpModal({
  show,
  convertToWebp,
  onChangeConvertToWebp,
  onConfirm,
  onSkip,
}) {
  if (!show) return null;

  return (
    <div className="modal-overlay modal-overlay--visible" id="webpModal">
      <div className="modal-box">
        <div className="modal-box__title">Конвертировать в WebP?</div>
        <div className="modal-box__text">
          JPEG и PNG файлы можно конвертировать в WebP для уменьшения веса и
          ускорения сайта.
        </div>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            margin: "12px 0",
          }}
        >
          <input
            type="checkbox"
            checked={convertToWebp}
            onChange={(e) => onChangeConvertToWebp(e.target.checked)}
          />
          <span>Конвертировать поддерживаемые изображения в WebP</span>
        </label>
        <div className="modal-box__actions">
          <button className="btn btn-primary" type="button" onClick={onConfirm}>
            Продолжить
          </button>
          <button className="btn btn-ghost" type="button" onClick={onSkip}>
            Без конвертации
          </button>
        </div>
      </div>
    </div>
  );
}
