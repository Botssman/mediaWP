// src/pages/media/PreviewModal.jsx
import "./PreviewModal.css";
import { useRef, useState } from "react";

export function PreviewModal({
  item,
  onClose,
  onBackdropClick,
  onCopyUrl,
  onSaveFields,
  onDownloadFile,
  onDeleteFile,
}) {
  if (!item) return null;

  const altRef = useRef(null);
  const titleRef = useRef(null);
  const captionRef = useRef(null);
  const descriptionRef = useRef(null);

  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | saved

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onBackdropClick?.(event);
    }
  };

  const handleInnerClick = (event) => {
    event.stopPropagation();
  };

  const handleCopyClick = () => {
    onCopyUrl?.(item);
  };

  const handleSaveClick = async () => {
    if (!onSaveFields) {
      return;
    }

    const fields = {
      alt: altRef.current ? altRef.current.value : "",
      title: titleRef.current ? titleRef.current.value : "",
      caption: captionRef.current ? captionRef.current.value : "",
      description: descriptionRef.current ? descriptionRef.current.value : "",
    };

    try {
      setSaveStatus("saving");
      await onSaveFields(item, fields);
      setSaveStatus("saved");

      setTimeout(() => {
        setSaveStatus("idle");
      }, 2000);
    } catch (e) {
      console.error(e);
      setSaveStatus("idle");
    }
  };

  const handleDownloadClick = () => {
    if (onDownloadFile) {
      onDownloadFile(item);
    } else if (item.url) {
      window.open(item.url, "_blank", "noopener");
    }
  };

  const handleDeleteClick = () => {
    onDeleteFile?.(item);
  };

  const sizeMeta = item.size_label || item.sizeLabel || "";
  const dimsMeta = item.dimensions || "";
  const metaText =
    sizeMeta && dimsMeta ? `${sizeMeta} · ${dimsMeta}` : sizeMeta || dimsMeta;

  return (
    <div
      className="preview-modal preview-modal--visible"
      onClick={handleBackdropClick}
    >
      <div className="preview-modal__inner" onClick={handleInnerClick}>
        {/* Верхний бар */}
        <div className="preview-modal__bar">
          <span className="preview-modal__fname">{item.name}</span>
          <span className="preview-modal__fmeta">{metaText}</span>

          {/* статус сохранения */}
          <span
            className="media-attachment__status"
            role="status"
            aria-live="polite"
          >
            {saveStatus === "saving" && (
              <>
                <span className="media-attachment__spinner" />
                <span className="media-attachment__saved">Сохранение...</span>
              </>
            )}
            {saveStatus === "saved" && (
              <span className="media-attachment__saved">Сохранено.</span>
            )}
          </span>

          <button
            className="preview-modal__btn"
            type="button"
            onClick={handleCopyClick}
            title="Копировать URL"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>

          <button
            className="preview-modal__btn"
            type="button"
            onClick={onClose}
            title="Закрыть"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Основное содержимое: слева картинка, справа детали */}
        <div className="preview-modal__content">
          {/* Левая колонка – картинка */}
          <div className="preview-modal__left">
            <div className="preview-modal__image-wrapper">
              <img
                className="preview-modal__img"
                src={item.url}
                alt={item.name}
              />
            </div>
          </div>

          {/* Правая колонка – детали/поля */}
          <div className="preview-modal__right">
            <div className="media-attachment">
              <h2 className="media-attachment__title">Детали вложения</h2>

              {/* Инфа по файлу */}
              <div className="media-attachment__info">
                <div className="media-attachment__details">
                  <div className="media-attachment__filename">{item.name}</div>

                  {item.uploadedAt && (
                    <div className="media-attachment__uploaded">
                      {item.uploadedAt}
                    </div>
                  )}

                  {(item.size_label || item.sizeLabel) && (
                    <div className="media-attachment__size">
                      {item.size_label || item.sizeLabel}
                    </div>
                  )}

                  {item.dimensions && (
                    <div className="media-attachment__dimensions">
                      {item.dimensions}
                    </div>
                  )}

                  {item.originalUrl && (
                    <div className="media-attachment__original">
                      Исходное изображение:{" "}
                      <a
                        href={item.originalUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {item.originalName || item.originalUrl}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Alt */}
              <div className="media-field">
                <label htmlFor="media-field-alt" className="media-field__label">
                  Атрибут alt
                </label>
                <textarea
                  id="media-field-alt"
                  className="media-field__control"
                  defaultValue={item.alt || ""}
                  ref={altRef}
                />
                <p className="media-field__hint">
                  Опишите назначение изображения. Оставьте пустым, если
                  изображение является только элементом декора.
                </p>
              </div>

              {/* Заголовок */}
              <div className="media-field">
                <label
                  htmlFor="media-field-title"
                  className="media-field__label"
                >
                  Заголовок
                </label>
                <input
                  type="text"
                  id="media-field-title"
                  className="media-field__control"
                  defaultValue={item.title || item.name || ""}
                  ref={titleRef}
                />
              </div>

              {/* Подпись */}
              <div className="media-field">
                <label
                  htmlFor="media-field-caption"
                  className="media-field__label"
                >
                  Подпись
                </label>
                <textarea
                  id="media-field-caption"
                  className="media-field__control"
                  defaultValue={item.caption || ""}
                  ref={captionRef}
                />
              </div>

              {/* Описание */}
              <div className="media-field">
                <label
                  htmlFor="media-field-description"
                  className="media-field__label"
                >
                  Описание
                </label>
                <textarea
                  id="media-field-description"
                  className="media-field__control"
                  defaultValue={item.description || ""}
                  ref={descriptionRef}
                />
              </div>

              {/* URL файла + копирование + Download/Delete */}
              <div className="media-field">
                <label htmlFor="media-field-url" className="media-field__label">
                  Ссылка на файл
                </label>
                <input
                  type="text"
                  id="media-field-url"
                  className="media-field__control media-field__control--readonly"
                  value={item.url}
                  readOnly
                />
                <div className="media-attachment__copy">
                  <button
                    type="button"
                    className="media-btn media-btn--green"
                    onClick={handleCopyClick}
                  >
                    Скопировать URL
                  </button>

                  <div className="media-attachment__link-actions">
                    <button
                      type="button"
                      className="media-btn media-btn--ghost"
                      onClick={handleDownloadClick}
                    >
                      Скачать
                    </button>
                    <button
                      type="button"
                      className="media-btn media-btn--danger"
                      onClick={handleDeleteClick}
                    >
                      Удалить навсегда
                    </button>
                  </div>
                </div>
              </div>

              {/* Кнопка сохранить — внизу справа */}
              <div className="media-attachment__actions">
                <button
                  type="button"
                  className="media-btn media-btn--primary"
                  onClick={handleSaveClick}
                >
                  Сохранить изменения
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
