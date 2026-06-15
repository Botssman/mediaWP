// src/pages/media/MediaGrid.jsx
import "./MediaGrid.css";

let dragItemIds = [];

let dragPreviewEl = null;
function getDragPreviewEl() {
  if (dragPreviewEl) return dragPreviewEl;

  const el = document.createElement("div");
  el.style.position = "fixed";
  el.style.top = "-1000px";
  el.style.left = "-1000px";
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.gap = "1.2rem";
  el.style.padding = "1.4rem 1.8rem";
  el.style.borderRadius = "1.4rem";
  el.style.background =
    "linear-gradient(135deg, rgba(15,23,42,0.98), rgba(30,41,59,0.96))";
  el.style.border = "1px solid rgba(148,163,184,0.22)";
  el.style.boxShadow = "0 1.2rem 3rem rgba(15,23,42,0.34)";
  el.style.color = "#fff";
  el.style.fontFamily =
    '"Inter", system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  el.style.pointerEvents = "none";
  el.style.zIndex = "99999";
  el.style.userSelect = "none";
  el.style.webkitUserSelect = "none";
  el.style.mozUserSelect = "none";
  el.style.msUserSelect = "none";
  el.style.transform = "translateZ(0)";

  const iconWrap = document.createElement("div");
  iconWrap.style.width = "4.6rem";
  iconWrap.style.height = "4.6rem";
  iconWrap.style.borderRadius = "1.1rem";
  iconWrap.style.background = "linear-gradient(135deg, #059669, #10b981)";
  iconWrap.style.position = "relative";
  iconWrap.style.flex = "0 0 auto";
  iconWrap.style.boxShadow = "0 .8rem 1.8rem rgba(16,185,129,0.28)";
  iconWrap.style.display = "flex";
  iconWrap.style.alignItems = "center";
  iconWrap.style.justifyContent = "center";

  const sheetBase = document.createElement("div");
  sheetBase.style.position = "absolute";
  sheetBase.style.width = "2.55rem";
  sheetBase.style.height = "3.2rem";
  sheetBase.style.borderRadius = ".45rem";
  sheetBase.style.background = "#ecfdf5";
  sheetBase.style.border = "1px solid rgba(5,150,105,0.22)";
  sheetBase.style.boxShadow = "0 .35rem .8rem rgba(15,23,42,0.18)";
  sheetBase.style.transform = "translate(0.35rem, 0.35rem)";

  const sheetMid = document.createElement("div");
  sheetMid.style.position = "absolute";
  sheetMid.style.width = "2.55rem";
  sheetMid.style.height = "3.2rem";
  sheetMid.style.borderRadius = ".45rem";
  sheetMid.style.background = "#f0fdf4";
  sheetMid.style.border = "1px solid rgba(255,255,255,0.18)";
  sheetMid.style.opacity = "0.78";
  sheetMid.style.transform = "translate(0.18rem, 0.18rem)";

  const sheetTop = document.createElement("div");
  sheetTop.style.position = "absolute";
  sheetTop.style.width = "2.55rem";
  sheetTop.style.height = "3.2rem";
  sheetTop.style.borderRadius = ".45rem";
  sheetTop.style.background = "#ffffff";
  sheetTop.style.border = "1px solid rgba(255,255,255,0.35)";
  sheetTop.style.opacity = "0.55";
  sheetTop.style.transform = "translate(0rem, 0rem)";

  const fold = document.createElement("div");
  fold.style.position = "absolute";
  fold.style.top = ".55rem";
  fold.style.right = ".45rem";
  fold.style.width = ".72rem";
  fold.style.height = ".72rem";
  fold.style.borderTop = "2px solid rgba(5,150,105,0.55)";
  fold.style.borderRight = "2px solid rgba(5,150,105,0.55)";
  fold.style.transform = "rotate(45deg)";
  fold.style.opacity = "0.9";

  const badge = document.createElement("div");
  badge.className = "mot-drag-preview-badge";
  badge.style.position = "absolute";
  badge.style.right = "-.35rem";
  badge.style.bottom = "-.35rem";
  badge.style.minWidth = "1.8rem";
  badge.style.height = "1.8rem";
  badge.style.padding = "0 .35rem";
  badge.style.borderRadius = "999px";
  badge.style.background = "#0f172a";
  badge.style.border = "2px solid #10b981";
  badge.style.display = "flex";
  badge.style.alignItems = "center";
  badge.style.justifyContent = "center";
  badge.style.fontSize = "1rem";
  badge.style.fontWeight = "700";
  badge.style.color = "#fff";
  badge.textContent = "1";

  iconWrap.appendChild(sheetBase);
  iconWrap.appendChild(sheetMid);
  iconWrap.appendChild(sheetTop);
  iconWrap.appendChild(fold);
  iconWrap.appendChild(badge);

  const textWrap = document.createElement("div");
  textWrap.style.display = "flex";
  textWrap.style.flexDirection = "column";
  textWrap.style.gap = ".25rem";
  textWrap.style.minWidth = "12rem";

  const label = document.createElement("span");
  label.className = "mot-drag-preview-label";
  label.textContent = "1 файл";
  label.style.fontSize = "1.55rem";
  label.style.fontWeight = "700";
  label.style.lineHeight = "1.1";
  label.style.color = "#f8fafc";
  label.style.letterSpacing = "0.01em";

  const sub = document.createElement("span");
  sub.textContent = "Перетащить в папку";
  sub.style.fontSize = "1.15rem";
  sub.style.fontWeight = "500";
  sub.style.lineHeight = "1.2";
  sub.style.color = "#94a3b8";

  textWrap.appendChild(label);
  textWrap.appendChild(sub);

  el.appendChild(iconWrap);
  el.appendChild(textWrap);

  document.body.appendChild(el);
  dragPreviewEl = el;
  return el;
}

export { dragItemIds };

export function MediaGrid({
  items = [],
  view,
  selectedIds = [],
  onItemClickSelect,
  onOpenFolder,
  onRenameFolder,
  onDeleteFolder,
  onMoveItem,
  creatingFolder,
  newFolderName,
  onNewFolderNameChange,
  onCreateFolderConfirm,
  onCreateFolderCancel,
  onPreviewFile,
  onCopyFileUrl,
  onDeleteFile,
  onRenameFile,
  onChooseFile,
}) {
  const gridClass =
    view === "list" ? "media-grid media-grid--list" : "media-grid";

  // Режим: выбираем featured image для записи?
  const isFeaturedMode =
    window.mediaOnTargetPickerConfig && window.mediaOnTargetPickerConfig.postId;

  const getExt = (name) => (name?.split(".").pop() || "").toLowerCase();

  const normalizeType = (rawType, name) => {
    if (!rawType && name) {
      const ext = getExt(name);
      if (["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(ext)) {
        return "image";
      }
      if (ext === "pdf") return "pdf";
      if (["doc", "docx"].includes(ext)) return "word";
      if (["xls", "xlsx", "csv"].includes(ext)) return "excel";
      if (["ppt", "pptx"].includes(ext)) return "powerpoint";
      if (["zip", "rar", "7z"].includes(ext)) return "archive";
      if (["mp4", "mov", "avi", "mkv", "webm"].includes(ext)) return "video";
      if (["mp3", "wav", "ogg", "flac"].includes(ext)) return "audio";
    }
    return rawType || "other";
  };

  const formatDate = (value) => {
    if (!value) return "";
    const ts = typeof value === "number" ? value * 1000 : Date.parse(value);
    if (!ts) return "";
    const d = new Date(ts);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yy = d.getFullYear();
    return `${dd}.${mm}.${yy}`;
  };

  const formatSize = (size) => {
    if (size == null) return "";
    const num = Number(size);
    if (!Number.isFinite(num) || num <= 0) return "";
    const kb = num / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} КБ`;
    const mb = kb / 1024;
    return `${mb.toFixed(2)} МБ`;
  };

  const getExtLabel = (name) => {
    const ext = getExt(name);
    if (!ext) return "";
    return ext.toUpperCase();
  };

  const renderFileThumb = (type, item) => {
    const ext = getExt(item.name);

    if (type === "image") {
      return (
        <div className="media-item__thumb">
          <img src={item.thumbUrl || item.url} alt={item.name} loading="lazy" />
        </div>
      );
    }

    if (type === "pdf") {
      return (
        <div className="media-item__thumb">
          <div className="file-thumb file-thumb--pdf">
            <div className="file-thumb__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="9" y1="15" x2="15" y2="15" />
              </svg>
            </div>
            <span className="file-thumb__ext">{ext || "pdf"}</span>
          </div>
        </div>
      );
    }

    if (type === "word") {
      return (
        <div className="media-item__thumb">
          <div className="file-thumb file-thumb--word">
            <div className="file-thumb__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="9" y1="13" x2="15" y2="13" />
                <line x1="9" y1="17" x2="15" y2="17" />
              </svg>
            </div>
            <span className="file-thumb__ext">{ext || "docx"}</span>
          </div>
        </div>
      );
    }

    if (type === "excel") {
      return (
        <div className="media-item__thumb">
          <div className="file-thumb file-thumb--excel">
            <div className="file-thumb__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <rect x="8" y="12" width="8" height="6" rx="1" />
              </svg>
            </div>
            <span className="file-thumb__ext">{ext || "xlsx"}</span>
          </div>
        </div>
      );
    }

    if (type === "powerpoint") {
      return (
        <div className="media-item__thumb">
          <div className="file-thumb file-thumb--powerpoint">
            <div className="file-thumb__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <polygon points="10 13 14 11 14 17" />
              </svg>
            </div>
            <span className="file-thumb__ext">{ext || "pptx"}</span>
          </div>
        </div>
      );
    }

    if (type === "video") {
      return (
        <div className="media-item__thumb">
          <div className="file-thumb file-thumb--video">
            <div className="file-thumb__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>
            <span className="file-thumb__ext">{ext || "vid"}</span>
          </div>
        </div>
      );
    }

    if (type === "audio") {
      return (
        <div className="media-item__thumb">
          <div className="file-thumb file-thumb--audio">
            <div className="file-thumb__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            </div>
            <span className="file-thumb__ext">{ext || "aud"}</span>
          </div>
        </div>
      );
    }

    if (type === "archive") {
      return (
        <div className="media-item__thumb">
          <div className="file-thumb file-thumb--archive">
            <div className="file-thumb__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <rect x="8" y="13" width="8" height="4" />
                <line x1="12" y1="13" x2="12" y2="17" />
              </svg>
            </div>
            <span className="file-thumb__ext">{ext || "zip"}</span>
          </div>
        </div>
      );
    }

    return (
      <div className="media-item__thumb">
        <div className="file-thumb file-thumb--other">
          <div className="file-thumb__icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <span className="file-thumb__ext">{ext || "file"}</span>
        </div>
      </div>
    );
  };

  const safeItems = Array.isArray(items) ? items : [];

  return (
    <div className={gridClass}>
      {creatingFolder && (
        <div className="media-create-folder">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{
              width: "1.5rem",
              height: "1.5rem",
              color: "var(--amber)",
            }}
          >
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>

          <input
            type="text"
            className="rename-input"
            autoFocus
            placeholder="Новая папка"
            value={newFolderName}
            onChange={(e) => onNewFolderNameChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onCreateFolderConfirm?.();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                onCreateFolderCancel?.();
              }
            }}
          />

          <button
            className="btn-icon"
            type="button"
            onClick={() => onCreateFolderConfirm?.()}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </button>

          <button
            className="btn-icon"
            type="button"
            onClick={() => onCreateFolderCancel?.()}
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
      )}

      {safeItems.map((item, index) => {
        const selected = selectedIds.includes(item.id);
        const fileType = normalizeType(item.type, item.name);

        const handleItemClick = (e) => {
          if (onItemClickSelect) {
            onItemClickSelect(item.id, index, {
              shiftKey: e.shiftKey,
              ctrlKey: e.ctrlKey,
              metaKey: e.metaKey,
            });
          }
        };

        const handleCheckClick = (e) => {
          e.stopPropagation();
          if (onItemClickSelect) {
            onItemClickSelect(item.id, index, {
              shiftKey: e.shiftKey,
              ctrlKey: e.ctrlKey,
              metaKey: e.metaKey,
            });
          }
        };

        const handleDoubleClick = () => {
          if (onChooseFile) {
            onChooseFile(item);
          } else if (fileType === "image" && onPreviewFile) {
            onPreviewFile(item);
          }
        };

        const handleDragStart = (e) => {
          if (selectedIds.length > 0 && selectedIds.includes(item.id)) {
            dragItemIds = [...selectedIds];
          } else {
            dragItemIds = [item.id];
          }

          e.dataTransfer.effectAllowed = "move";

          try {
            const count = dragItemIds.length;
            if (
              count > 1 &&
              e.dataTransfer &&
              typeof e.dataTransfer.setDragImage === "function"
            ) {
              const preview = getDragPreviewEl();
              const label = preview.querySelector(".mot-drag-preview-label");
              const badge = preview.querySelector(".mot-drag-preview-badge");

              if (label) {
                label.textContent = `${count} файл${
                  count === 1 ? "" : count >= 2 && count <= 4 ? "а" : "ов"
                }`;
              }
              if (badge) {
                badge.textContent = String(count);
              }

              e.dataTransfer.setDragImage(preview, 36, 28);
            }
          } catch {
            // ignore
          }
        };

        const sizeRaw = item.sizeLabel || formatSize(item.size);
        const extLabel = getExtLabel(item.name);
        const dateLabel = item.dateLabel || formatDate(item.date);

        const sizeLabel = sizeRaw;
        const metaLabel = extLabel ? `${extLabel}` : "";

        // Обработчик для выбора featured image
        const handleChooseFeatured = (file) => {
          const postId =
            window.mediaOnTargetPickerConfig &&
            window.mediaOnTargetPickerConfig.postId
              ? Number(window.mediaOnTargetPickerConfig.postId)
              : null;

          const attachmentUrl = file.thumbUrl || file.url || "";

          try {
            if (window.opener && !window.opener.closed) {
              window.opener.postMessage(
                {
                  type: "MOT_SET_FEATURED_IMAGE",
                  attachmentId: Number(file.id),
                  attachmentUrl: attachmentUrl,
                  attachment: {
                    id: Number(file.id),
                    url: attachmentUrl,
                  },
                  postId: postId,
                },
                window.location.origin
              );
            }
          } catch (e) {
            console.error("MOT (picker): error in postMessage:", e);
          }

          window.close();
        };

        return (
          <div
            key={`file-${item.id}`}
            className={"media-item" + (selected ? " media-item--selected" : "")}
            onClick={handleItemClick}
            onDoubleClick={handleDoubleClick}
            draggable
            onDragStart={handleDragStart}
          >
            <div className="media-item__check" onClick={handleCheckClick}>
              {selected && (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </div>

            <div className="media-item__actions">
              {onRenameFile && (
                <button
                  className="media-item__act"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const newName = window.prompt("Новое имя файла", item.name);
                    if (newName) {
                      onRenameFile(item, newName);
                    }
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
              )}

              {fileType === "image" && onPreviewFile && (
                <button
                  className="media-item__act"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPreviewFile(item);
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    <line x1="11" y1="8" x2="11" y2="14" />
                    <line x1="8" y1="11" x2="14" y2="11" />
                  </svg>
                </button>
              )}

              {onCopyFileUrl && (
                <button
                  className="media-item__act media-item__act--copy"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopyFileUrl(item);
                  }}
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
              )}

              {onDeleteFile && (
                <button
                  className="media-item__act media-item__act--del"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteFile(item);
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </button>
              )}
            </div>

            {renderFileThumb(fileType, item)}

            {onChooseFile && (
              <button
                type="button"
                className="media-item__overlay-choose"
                onClick={(e) => {
                  e.stopPropagation();

                  if (isFeaturedMode) {
                    // режим выбора featured image
                    handleChooseFeatured(item);
                  } else {
                    // обычный сценарий (ACF, галереи и т.п.)
                    onChooseFile(item);
                  }
                }}
              ></button>
            )}

            <div className="media-item__info">
              <div className="media-item__name">{item.name}</div>
              <div className="media-item__meta">
                <span>
                  {sizeLabel}
                  {sizeLabel && metaLabel && " · "}
                  {metaLabel}
                  {(sizeLabel || metaLabel) && dateLabel ? " · " : ""}
                  {dateLabel}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
