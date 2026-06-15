import "./MediaLibrary.css";
import { useState, useMemo, useRef, useCallback } from "react";
import { MediaGrid } from "./MediaGrid.jsx";
import { MediaPagination } from "./MediaPagination.jsx";
import { useMediaLibrary } from "./hooks/useMediaLibrary.js";
import { MediaToolbar } from "./MediaToolbar.jsx";
import { MediaSidebar } from "./MediaSidebar.jsx";
import { MediaDragProvider } from "./MediaDragContext.jsx";
import { MediaBulkBar } from "./MediaBulkBar.jsx";
import { WebpModal } from "./WebpModal.jsx";
import { PreviewModal } from "./PreviewModal.jsx";
import { updateFileMetaApi } from "./mediaApi.js";
import { useMediaDropzone } from "./hooks/useMediaDropzone.js";

let deleteConfirmLock = false;

export default function MediaLibraryPage() {
  const [previewItem, setPreviewItem] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const leaveTimer = useRef(null);

  const {
    IS_PICKER,
    PICKER_MULTIPLE,

    view,
    filterType,
    search,
    sort,
    selectedIds,
    currentFolder,
    loading,
    error,
    page,
    perPage,
    totalCount,
    grandTotal,
    storage,
    storageUsedText,
    storageTotalText,
    storagePercent,
    moveDialogOpen,
    moveTargetFolderId,
    showWebpModal,
    convertToWebp,
    hasSelection,
    totalPages,
    allFoldersForMove,
    visibleItems,
    folders,

    setView,
    setFilterType,
    setSearch,
    setSort,
    setConvertToWebp,
    setMoveDialogOpen,
    setMoveTargetFolderId,

    handleOpenFolder,
    handleGoUp,
    handleItemClickSelect,
    handleSelectAll,
    handleClearSelection,
    handleOpenMoveDialog,
    handleConfirmMoveToTargetFolder,
    handleCloseMoveDialog,
    handleCreateFolder,
    handleCreateSubfolder,
    handleRenameFolder,
    handleDeleteFolder,
    handleCopyFileUrl,
    handleDeleteFile,
    handleRenameFile,
    handleBulkDelete,
    handleUploadFiles,
    handleChooseFileForParentSingle: baseHandleChooseFileForParentSingle,
    handleSubmitMultipleToParent,
    handlePageChange,
    handlePerPageChange,
    handleMoveItem,
    handleConfirmWebpModal,
    handleSkipWebpModal,
  } = useMediaLibrary();

  const { fileInputRef, handleUploadButtonClick } = useMediaDropzone({
    handleUploadFiles,
  });

  const handleDragOver = useCallback((e) => {
    if (!e.dataTransfer || !e.dataTransfer.files) return;
    e.preventDefault();
    e.stopPropagation();
    if (leaveTimer.current) {
      clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    if (!e.dataTransfer || !e.dataTransfer.files) return;
    e.preventDefault();
    e.stopPropagation();

    // небольшая задержка, чтобы не было мерцания при движении по краю зоны
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => {
      setIsDragOver(false);
    }, 120);
  }, []);

  const handleDrop = useCallback(
    (e) => {
      if (!e.dataTransfer || !e.dataTransfer.files) return;
      e.preventDefault();
      e.stopPropagation();
      if (leaveTimer.current) {
        clearTimeout(leaveTimer.current);
        leaveTimer.current = null;
      }
      setIsDragOver(false);
      const files = e.dataTransfer.files;
      if (!files || files.length === 0) return;
      handleUploadFiles(files);
    },
    [handleUploadFiles]
  );

  const storageLoaded = storage.loaded ?? storage.total > 0;

  const fileItems = useMemo(
    () =>
      Array.isArray(visibleItems)
        ? visibleItems.filter((item) => item._type === "file")
        : [],
    [visibleItems]
  );

  const breadcrumbFolders = useMemo(() => {
    if (!currentFolder || !currentFolder.id) {
      return [];
    }

    const byId = new Map((folders || []).map((f) => [Number(f.id), f]));

    const chain = [];
    let curId = Number(currentFolder.id);
    let guard = 1000;

    while (curId && guard-- > 0) {
      const f = byId.get(curId);
      if (!f) break;
      chain.push({
        id: f.id,
        name: f.name,
      });
      if (!f.parentId) break;
      curId = Number(f.parentId);
    }

    return chain.reverse();
  }, [currentFolder, folders]);

  const handlePreviewFile = (item) => {
    setPreviewItem(item);
  };

  const handleClosePreview = () => {
    setPreviewItem(null);
  };

  const handlePreviewBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      handleClosePreview();
    }
  };

  const handleCopyPreviewUrl = () => {
    if (!previewItem) return;
    handleCopyFileUrl(previewItem);
  };

  const handleDownloadPreviewFile = () => {
    if (!previewItem || !previewItem.url) return;

    const filename =
      previewItem.name ||
      previewItem.title ||
      previewItem.url.split("/").pop().split("?")[0].split("#")[0];

    const a = document.createElement("a");
    a.href = previewItem.url;
    a.download = filename;
    a.target = "_blank";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleGridDelete = async (item) => {
    if (!item) return;

    if (deleteConfirmLock) return;
    deleteConfirmLock = true;

    const confirmed = window.confirm(
      `Удалить навсегда файл "${item.name}"? Это действие нельзя отменить.`
    );

    if (!confirmed) {
      deleteConfirmLock = false;
      return;
    }

    await handleDeleteFile(item);

    setTimeout(() => {
      deleteConfirmLock = false;
    }, 0);
  };

  const handleModalDelete = async (item) => {
    if (!item) return;

    if (deleteConfirmLock) return;
    deleteConfirmLock = true;

    const confirmed = window.confirm(
      `Удалить навсегда файл "${item.name}"? Это действие нельзя отменить.`
    );

    if (!confirmed) {
      deleteConfirmLock = false;
      return;
    }

    await handleDeleteFile(item);

    setPreviewItem((current) =>
      current && current.id === item.id ? null : current
    );

    setTimeout(() => {
      deleteConfirmLock = false;
    }, 0);
  };

  const handleSavePreviewFields = async (item, fields) => {
    if (!item || !item.id) return;

    await updateFileMetaApi({
      fileId: item.id,
      alt: fields.alt,
      title: fields.title,
      caption: fields.caption,
      description: fields.description,
    });

    setPreviewItem((prev) =>
      prev && prev.id === item.id ? { ...prev, ...fields } : prev
    );
  };

  // === НАЧАЛО: логика установки featured image ===

  const setFeaturedImage = async (postId, attachmentId) => {
    const res = await fetch("/wp-json/media-on-target/v1/set-featured", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Без X-WP-Nonce, т.к. permission_callback = '__return_true'
      },
      body: JSON.stringify({
        post_id: postId,
        attachment_id: attachmentId,
      }),
      credentials: "same-origin",
    });

    if (!res.ok) {
      let data = {};
      try {
        data = await res.json();
      } catch (e) {}
      const msg =
        data?.message ||
        data?.error ||
        "Не удалось установить изображение записи";
      throw new Error(msg);
    }

    // Обновляем hidden-поле и UI в родительском окне
    try {
      const doc =
        window.opener && !window.opener.closed
          ? window.opener.document
          : document;

      const hidden = doc.querySelector("#_thumbnail_id");
      if (hidden) {
        hidden.value = String(attachmentId);
      }

      // Меняем текст кнопки и показываем ссылку "Удалить изображение"
      const setLink = doc.querySelector("#set-post-thumbnail");
      if (setLink) {
        const textNode = setLink.querySelector("span") || setLink;
        if (textNode && textNode.textContent) {
          textNode.textContent = "Изменить изображение записи";
        }
      }

      const removeLink = doc.querySelector("#remove-post-thumbnail");
      if (removeLink) {
        removeLink.style.display = "";
      }
    } catch (e) {}

    return res.json();
  };

  const IS_FEATURED_PICKER =
    typeof window !== "undefined" &&
    window.location.search.includes("mot_mode=picker") &&
    window.location.search.includes("mot_post_id=");

  const getMotPostIdFromUrl = () => {
    if (typeof window === "undefined") return null;
    try {
      const params = new URLSearchParams(window.location.search);
      const id = params.get("mot_post_id");
      return id ? Number(id) : null;
    } catch (e) {
      return null;
    }
  };

  const handleChooseFileForParentSingle = (item) => {
    const isFeaturedMode = IS_FEATURED_PICKER;

    if (!item || !item.id) {
      return;
    }

    // если это не наш режим выбора featured image — оставляем старое поведение
    if (!isFeaturedMode) {
      if (baseHandleChooseFileForParentSingle) {
        baseHandleChooseFileForParentSingle(item);
      }
      return;
    }

    const postId = getMotPostIdFromUrl();
    if (!postId) {
      return;
    }

    setFeaturedImage(postId, Number(item.id))
      .then(() => {
        // Успешно: закрываем окно пикера
        window.close();
      })
      .catch((e) => {
        // Можно вывести console.error, но не ломаем UX
        console.error("MOT: setFeaturedImage error", e);
      });
  };

  // === КОНЕЦ: логика установки featured image ===

  return (
    <MediaDragProvider>
      <>
        <div className="media-layout">
          <MediaSidebar
            folders={folders}
            currentFolderId={currentFolder?.id ?? null}
            totalFiles={totalCount}
            storageText={
              storage.loaded
                ? `${storageUsedText} / ${storageTotalText}`
                : "— / —"
            }
            storagePercent={storagePercent}
            onNavigateRoot={() => handleOpenFolder(null)}
            onNavigateFolder={handleOpenFolder}
            onCreateFolder={handleCreateFolder}
            onCreateSubfolder={handleCreateSubfolder}
            onRenameFolder={(id) => handleRenameFolder(id)}
            onDeleteFolder={handleDeleteFolder}
            onMoveItem={handleMoveItem}
          />

          <div className="sidebar-overlay" id="sidebarOverlay"></div>
          <button className="sidebar-toggle" id="sidebarToggle" type="button">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </button>

          <main
            className="media-content"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              type="file"
              multiple
              ref={fileInputRef}
              style={{ display: "none" }}
              onChange={(e) => {
                const files = e.target.files;
                if (files && files.length > 0) {
                  handleUploadFiles(files);
                }
                e.target.value = "";
              }}
            />

            <MediaToolbar
              search={search}
              onSearchChange={setSearch}
              filterType={filterType}
              onFilterTypeChange={setFilterType}
              sort={sort}
              onSortChange={setSort}
              view={view}
              onViewChange={setView}
              totalCount={totalCount}
              grandTotal={grandTotal}
              canGoUp={!!currentFolder}
              onGoUp={handleGoUp}
              onCreateFolder={handleCreateFolder}
              onUploadClick={handleUploadButtonClick}
              storageLoaded={storage.loaded}
              storageText={
                storage.loaded
                  ? `${storageUsedText} / ${storageTotalText}`
                  : "— / —"
              }
              storagePercent={storagePercent}
              isPicker={IS_PICKER}
              pickerMultiple={PICKER_MULTIPLE}
              hasSelection={hasSelection}
              onConfirmSelection={
                IS_PICKER && PICKER_MULTIPLE
                  ? handleSubmitMultipleToParent
                  : null
              }
              breadcrumbFolders={breadcrumbFolders}
              onNavigateBreadcrumb={handleOpenFolder}
              onGoUpToRoot={() => handleOpenFolder(null)}
            />

            <MediaBulkBar
              visible={hasSelection}
              selectedCount={selectedIds.length}
              onSelectAll={handleSelectAll}
              onBulkMove={handleOpenMoveDialog}
              onBulkDelete={handleBulkDelete}
              onClearSelection={handleClearSelection}
              showApply={IS_PICKER && PICKER_MULTIPLE}
              onApply={
                IS_PICKER && PICKER_MULTIPLE
                  ? handleSubmitMultipleToParent
                  : null
              }
            />

            <div id="mediaGrid" className="media-grid-wrapper">
              {loading && (
                <div className="media-loading">Загрузка медиа...</div>
              )}
              {error && !loading && (
                <div className="media-error">Ошибка: {error}</div>
              )}
              {!loading && !error && (
                <MediaGrid
                  items={fileItems}
                  view={view}
                  selectedIds={selectedIds}
                  onItemClickSelect={handleItemClickSelect}
                  onOpenFolder={null}
                  onRenameFolder={null}
                  onDeleteFolder={null}
                  onMoveItem={handleMoveItem}
                  creatingFolder={false}
                  newFolderName=""
                  onNewFolderNameChange={() => {}}
                  onCreateFolderConfirm={() => {}}
                  onCreateFolderCancel={() => {}}
                  onPreviewFile={handlePreviewFile}
                  onCopyFileUrl={handleCopyFileUrl}
                  onDeleteFile={handleGridDelete}
                  onRenameFile={handleRenameFile}
                  onChooseFile={
                    IS_PICKER && !PICKER_MULTIPLE
                      ? handleChooseFileForParentSingle
                      : null
                  }
                  isPicker={IS_PICKER}
                  isMultiple={PICKER_MULTIPLE}
                />
              )}
            </div>

            <MediaPagination
              page={page}
              totalPages={totalPages}
              perPage={perPage}
              totalItems={totalCount}
              onChangePage={handlePageChange}
              onChangePerPage={handlePerPageChange}
            />
          </main>
        </div>

        <PreviewModal
          item={previewItem}
          onClose={handleClosePreview}
          onBackdropClick={handlePreviewBackdropClick}
          onCopyUrl={handleCopyPreviewUrl}
          onSaveFields={handleSavePreviewFields}
          onDownloadFile={handleDownloadPreviewFile}
          onDeleteFile={handleModalDelete}
        />

        <div
          className={
            "modal-overlay" + (moveDialogOpen ? " modal-overlay--visible" : "")
          }
          id="moveModal"
        >
          <div className="modal-box">
            <div className="modal-box__title" style={{ marginBottom: "1rem" }}>
              Переместить в папку
            </div>
            <div className="move-modal__list" id="moveFolderList">
              {allFoldersForMove.map((f) => (
                <button
                  key={f.id ?? "root"}
                  type="button"
                  className={
                    "move-modal__folder" +
                    ((moveTargetFolderId ?? null) === (f.id ?? null)
                      ? " move-modal__folder--selected"
                      : "")
                  }
                  onClick={() => setMoveTargetFolderId(f.id ?? null)}
                >
                  <span className="move-modal__folder-name">
                    {f.id === null ? "Корень" : `${f.name} (ID ${f.id})`}
                  </span>
                </button>
              ))}
            </div>
            <div className="modal-box__actions">
              <button
                className="btn btn-ghost"
                type="button"
                onClick={handleCloseMoveDialog}
              >
                Отмена
              </button>
              <button
                className="btn btn-primary"
                type="button"
                onClick={handleConfirmMoveToTargetFolder}
              >
                Переместить
              </button>
            </div>
          </div>
        </div>

        <WebpModal
          show={showWebpModal}
          convertToWebp={convertToWebp}
          onChangeConvertToWebp={setConvertToWebp}
          onConfirm={handleConfirmWebpModal}
          onSkip={handleSkipWebpModal}
        />

        <div
          className={
            "media-dropzone" + (isDragOver ? " media-dropzone--over" : "")
          }
          onDragOver={(e) => {
            if (!e.dataTransfer || !e.dataTransfer.files) return;
            e.preventDefault();
            e.stopPropagation();
          }}
          onDrop={(e) => {
            if (!e.dataTransfer || !e.dataTransfer.files) return;
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver(false);
            const dt = e.dataTransfer;
            if (!dt || !dt.files || dt.files.length === 0) return;
            handleUploadFiles(dt.files);
          }}
        >
          <div className="media-dropzone__box">
            <div className="media-dropzone__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </div>
            <div className="media-dropzone__text">Перетащите файлы сюда</div>
            <div className="media-dropzone__hint">
              Они будут загружены в текущую папку
            </div>
          </div>
        </div>
      </>
    </MediaDragProvider>
  );
}
