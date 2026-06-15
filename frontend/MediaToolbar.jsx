import "./MediaToolbar.css";

export function MediaToolbar({
  search,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  sort,
  onSortChange,
  view,
  onViewChange,
  totalCount,
  grandTotal, // общее количество файлов во всей медиатеке
  canGoUp,
  onGoUp,
  onCreateFolder,
  onUploadClick,
  storageLoaded,
  storageText,
  storagePercent,
  isPicker,
  pickerMultiple,
  hasSelection,
  onConfirmSelection,
  breadcrumbFolders = [], // [{ id, name }]
  onNavigateBreadcrumb, // (folderId) => void
  onGoUpToRoot, // () => void
}) {
  const showConfirmButton =
    isPicker &&
    pickerMultiple &&
    hasSelection &&
    typeof onConfirmSelection === "function";

  const hasBreadcrumb =
    Array.isArray(breadcrumbFolders) && breadcrumbFolders.length > 0;

  const handleClickRoot = () => {
    // если есть явный переход в корень — используем его
    if (typeof onGoUpToRoot === "function") {
      onGoUpToRoot();
      return;
    }
    // fallback: пока есть возможность подниматься — вызываем onGoUp
    if (typeof onGoUp === "function" && canGoUp) {
      onGoUp();
    }
  };

  const handleClickBreadcrumb = (folderId) => {
    if (typeof onNavigateBreadcrumb === "function") {
      onNavigateBreadcrumb(folderId);
    }
  };

  // Текст для блока количества файлов:
  // - если есть grandTotal и он отличается от totalCount — "N файлов (всего M)"
  // - иначе показываем одно число
  const filesInfoText =
    typeof grandTotal === "number" &&
    grandTotal > 0 &&
    typeof totalCount === "number" &&
    totalCount !== grandTotal
      ? `${totalCount} файлов (всего ${grandTotal})`
      : `${
          typeof grandTotal === "number" && grandTotal > 0
            ? grandTotal
            : totalCount || 0
        } файлов`;

  return (
    <div className="media-tbar">
      {/* 1-я строка: хлебные крошки, поиск, загрузка */}
      <div className="media-toolbar__row">
        <div className="media-breadcrumb">
          {/* корень */}
          <button
            type="button"
            className={
              "media-breadcrumb__root" +
              (!hasBreadcrumb ? " media-breadcrumb__current" : "")
            }
            onClick={handleClickRoot}
          >
            Медиабиблиотека
          </button>

          {/* вложенные папки */}
          {hasBreadcrumb &&
            breadcrumbFolders.map((folder, index) => {
              const isLast = index === breadcrumbFolders.length - 1;
              return (
                <span key={folder.id} className="media-breadcrumb__segment">
                  <span className="media-breadcrumb__sep">/</span>
                  {isLast ? (
                    <span className="media-breadcrumb__folder media-breadcrumb__current">
                      {folder.name}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="media-breadcrumb__folder"
                      onClick={() => handleClickBreadcrumb(folder.id)}
                    >
                      {folder.name}
                    </button>
                  )}
                </span>
              );
            })}
        </div>

        <div className="media-search">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Поиск файлов..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        {/* Вверх */}
        <button
          className="btn btn-ghost"
          type="button"
          title="Вверх"
          onClick={onGoUp}
          disabled={!canGoUp}
        >
          ↑ Вверх
        </button>

        {/* Создать папку */}
        <button
          className="btn btn-ghost"
          title="Создать папку"
          type="button"
          onClick={onCreateFolder}
        >
          <span>Папка</span>
        </button>

        {/* Загрузить файлы */}
        <button
          className="btn btn-primary"
          type="button"
          title="Загрузить файлы"
          onClick={onUploadClick}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            width="1.3rem"
            height="1.3rem"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span>Загрузить</span>
        </button>

        {showConfirmButton && (
          <button
            className="btn btn-primary"
            type="button"
            style={{ marginLeft: ".5rem" }}
            onClick={onConfirmSelection}
          >
            Выбрать
          </button>
        )}
      </div>

      {/* 2-я строка: фильтры, сортировка, вид, инфо */}
      <div className="media-toolbar__row">
        <div className="media-filters" id="filterTabs">
          <button
            className={
              "filter-tab" + (filterType === "all" ? " filter-tab--active" : "")
            }
            type="button"
            onClick={() => onFilterTypeChange("all")}
          >
            Все
          </button>
          <button
            className={
              "filter-tab" +
              (filterType === "image" ? " filter-tab--active" : "")
            }
            type="button"
            onClick={() => onFilterTypeChange("image")}
          >
            Изображения
          </button>
          <button
            className={
              "filter-tab" +
              (filterType === "video" ? " filter-tab--active" : "")
            }
            type="button"
            onClick={() => onFilterTypeChange("video")}
          >
            Видео
          </button>
          <button
            className={
              "filter-tab" +
              (filterType === "document" ? " filter-tab--active" : "")
            }
            type="button"
            onClick={() => onFilterTypeChange("document")}
          >
            Документы
          </button>
          <button
            className={
              "filter-tab" +
              (filterType === "other" ? " filter-tab--active" : "")
            }
            type="button"
            onClick={() => onFilterTypeChange("other")}
          >
            Другое
          </button>
        </div>

        <div className="media-sort">
          <select value={sort} onChange={(e) => onSortChange(e.target.value)}>
            <option value="name_asc">По имени ↑</option>
            <option value="name_desc">По имени ↓</option>
            <option value="date_desc">По дате ↓</option>
            <option value="date_asc">По дате ↑</option>
            <option value="size_desc">По размеру ↓</option>
            <option value="size_asc">По размеру ↑</option>
            <option value="type_asc">По типу</option>
          </select>
        </div>

        <div style={{ display: "flex", gap: ".25rem" }}>
          <button
            className={
              "btn-icon" + (view === "grid" ? " btn-icon--active" : "")
            }
            id="btnGrid"
            title="Сетка"
            type="button"
            onClick={() => onViewChange("grid")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
            </svg>
          </button>

          <button
            className={
              "btn-icon" + (view === "list" ? " btn-icon--active" : "")
            }
            id="btnList"
            title="Список"
            type="button"
            onClick={() => onViewChange("list")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" />
              <line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
          </button>
        </div>

        <div className="media-info">
          <span>{filesInfoText}</span>

          <div className="media-storage">
            <span>{storageLoaded ? storageText : "— / —"}</span>
            <div className="media-storage__bar">
              <div
                className="media-storage__fill"
                style={{
                  width: `${storageLoaded ? storagePercent : 0}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
