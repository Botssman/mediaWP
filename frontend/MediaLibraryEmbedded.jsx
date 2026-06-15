// src/pages/media/MediaLibraryEmbedded.jsx
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import "./MediaLibrary.css";
import { MediaToolbar } from "./MediaToolbar.jsx";
import { MediaBulkBar } from "./MediaBulkBar.jsx";
import { MediaGrid } from "./MediaGrid.jsx";
import { MediaPagination } from "./MediaPagination.jsx";

export function MediaLibraryEmbedded({
  mode = "all", // "all" | "image"
  onSelect, // (file) => void
}) {
  const [view, setView] = useState("grid");
  const [filterType, setFilterType] = useState(
    mode === "image" ? "image" : "all"
  );
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("date_desc");
  const [selectedIds, setSelectedIds] = useState([]);

  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [currentFolder, setCurrentFolder] = useState(null);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);
  const [totalCount, setTotalCount] = useState(0);

  const [previewFile, setPreviewFile] = useState(null);

  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2500);
  };

  const [storage, setStorage] = useState({
    used: 0,
    total: 0,
    loaded: false,
  });

  // ------- загрузка данных (копия из MediaLibraryPage, но без upload/dropzone) -------
  const loadMedia = useCallback(
    async (pageArg, perPageArg) => {
      const nextPage = pageArg ?? 1;
      const nextPerPage = perPageArg ?? perPage;

      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();
        if (currentFolderId !== null) {
          params.set("folderId", String(currentFolderId));
        }
        params.set("page", String(nextPage));
        params.set("perPage", String(nextPerPage));

        if (mode === "image") {
          params.set("type", "image");
        }

        const res = await fetch(
          "/api/cmsedit/media" + (params.toString() ? `?${params}` : ""),
          { credentials: "include" }
        );

        const data = await res.json();

        if (!res.ok || !data.ok) {
          setError(data.error || "Не удалось загрузить медиа");
          return;
        }

        setFolders(data.folders || []);
        setFiles(data.files || []);
        setCurrentFolderId(data.folderId ?? null);
        setCurrentFolder(data.currentFolder || null);
        setSelectedIds([]);

        setPage(data.page || nextPage);
        setPerPage(data.perPage || nextPerPage);
        setTotalCount(
          data.total ??
            (Array.isArray(data.files) ? data.files.length : 0) +
              (Array.isArray(data.folders) ? data.folders.length : 0)
        );
      } catch (e) {
        setError("Ошибка сети при загрузке медиа");
        console.error("Media load error:", e);
      } finally {
        setLoading(false);
      }
    },
    [currentFolderId, perPage, mode]
  );

  useEffect(() => {
    setPage(1);
    loadMedia(1, perPage);
  }, [currentFolderId, perPage, loadMedia]);

  // дисковое пространство
  useEffect(() => {
    let aborted = false;

    async function loadStorage() {
      try {
        const res = await fetch("/api/cmsedit/media/storage", {
          credentials: "include",
        });
        const data = await res.json();

        if (!res.ok || !data.ok || aborted) return;

        setStorage({
          used: data.used,
          total: data.total,
          loaded: true,
        });
      } catch (e) {
        console.error("load storage error:", e);
      }
    }

    loadStorage();

    return () => {
      aborted = true;
    };
  }, []);

  const hasSelection = selectedIds.length > 0;

  // пагинация (та же логика)
  const handlePageChange = (nextPage) => {
    if (nextPage === page || nextPage < 1) return;
    const totalPages = Math.max(1, Math.ceil(totalCount / perPage));
    if (nextPage > totalPages) return;
    loadMedia(nextPage, perPage);
  };

  const handlePerPageChange = (nextPerPage) => {
    if (nextPerPage === perPage) return;
    setPage(1);
    loadMedia(1, nextPerPage);
  };

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalCount / perPage)),
    [totalCount, perPage]
  );

  // фильтрация/сортировка (1:1)
  function isDocumentType(t) {
    return ["pdf", "word", "excel", "powerpoint"].includes(t);
  }

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    let folderList = folders.filter(
      (f) => (f.parentId ?? null) === (currentFolderId ?? null)
    );

    let fileList = files.filter(
      (f) => (f.folderId ?? null) === (currentFolderId ?? null)
    );

    if (filterType !== "all") {
      if (filterType === "image") {
        fileList = fileList.filter((f) => f.type === "image");
      } else if (filterType === "video") {
        fileList = fileList.filter((f) => f.type === "video");
      } else if (filterType === "document") {
        fileList = fileList.filter((f) => isDocumentType(f.type));
      } else if (filterType === "other") {
        fileList = fileList.filter(
          (f) => !["image", "video"].includes(f.type) && !isDocumentType(f.type)
        );
      }
    }

    if (q) {
      folderList = folderList.filter((f) => f.name.toLowerCase().includes(q));
      fileList = fileList.filter((f) => f.name.toLowerCase().includes(q));
    }

    const [field, dir] = sort.split("_");
    const asc = dir === "asc";

    const compareBy = (a, b) => {
      let va;
      let vb;

      if (field === "name") {
        va = a.name.toLowerCase();
        vb = b.name.toLowerCase();
      } else if (field === "date") {
        va = a.date || a.createdAt || 0;
        vb = b.date || b.createdAt || 0;
      } else if (field === "size") {
        va = a.size || 0;
        vb = b.size || 0;
      } else if (field === "type") {
        va = a.type || "";
        vb = b.type || "";
      } else {
        return 0;
      }

      if (va < vb) return asc ? -1 : 1;
      if (va > vb) return asc ? 1 : -1;
      return 0;
    };

    folderList = [...folderList].sort(compareBy);
    fileList = [...fileList].sort(compareBy);

    return [
      ...folderList.map((f) => ({ ...f, _type: "folder" })),
      ...fileList.map((f) => ({ ...f, _type: "file" })),
    ];
  }, [folders, files, currentFolderId, filterType, search, sort]);

  const storageTotalGB =
    storage.total > 0 ? (storage.total / 1024 ** 3).toFixed(1) : "0.0";
  const storageUsedGB =
    storage.total > 0 ? (storage.used / 1024 ** 3).toFixed(1) : "0.0";
  const storagePercent =
    storage.total > 0 ? Math.min(100, (storage.used / storage.total) * 100) : 0;

  const handleOpenFolder = (folderId) => {
    setCurrentFolderId(folderId ?? null);
  };

  const handleGoUp = () => {
    if (!currentFolder) return;
    setCurrentFolderId(currentFolder.parentId ?? null);
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    const folderIdsInCurrent = folders
      .filter((f) => (f.parentId ?? null) === (currentFolderId ?? null))
      .map((f) => f.id);
    const fileIdsInCurrent = files
      .filter((f) => (f.folderId ?? null) === (currentFolderId ?? null))
      .map((f) => f.id);

    setSelectedIds([...new Set([...folderIdsInCurrent, ...fileIdsInCurrent])]);
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handlePreviewFile = (file) => {
    if (onSelect) {
      onSelect(file);
    } else {
      setPreviewFile(file);
    }
  };

  const handleCopyFileUrl = (file) => {
    if (!file?.url) return;
    navigator.clipboard
      .writeText(file.url)
      .catch((e) => console.error("Copy URL error:", e));
  };

  return (
    <>
      <div className="media-main media-main--embedded">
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
          canGoUp={!!currentFolder}
          onGoUp={handleGoUp}
          onCreateFolder={null}
          onUploadClick={null}
          storageLoaded={storage.loaded}
          storageText={`${storageUsedGB} / ${storageTotalGB} ГБ`}
          storagePercent={storagePercent}
        />

        <MediaBulkBar
          visible={hasSelection}
          selectedCount={selectedIds.length}
          onClearSelection={handleClearSelection}
          onSelectAll={handleSelectAll}
          onBulkMove={null}
          onBulkDelete={null}
        />

        <MediaGrid
          items={visibleItems}
          view={view}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onOpenFolder={handleOpenFolder}
          onRenameFolder={null}
          onDeleteFolder={null}
          onMoveItem={null}
          creatingFolder={false}
          newFolderName=""
          onNewFolderNameChange={() => {}}
          onCreateFolderConfirm={() => {}}
          onCreateFolderCancel={() => {}}
          onPreviewFile={handlePreviewFile}
          onCopyFileUrl={handleCopyFileUrl}
          onDeleteFile={null}
          onRenameFile={null}
        />

        <MediaPagination
          page={page}
          totalPages={totalPages}
          perPage={perPage}
          totalItems={totalCount}
          onChangePage={handlePageChange}
          onChangePerPage={handlePerPageChange}
        />
      </div>

      {previewFile && (
        <div
          className="preview-modal preview-modal--visible"
          onClick={() => setPreviewFile(null)}
        >
          <button
            type="button"
            className="preview-modal-close"
            onClick={() => setPreviewFile(null)}
          >
            ×
          </button>
          <div
            className="preview-modal-inner"
            onClick={(e) => e.stopPropagation()}
          >
            {previewFile.type === "image" && previewFile.url && (
              <img
                className="preview-modal-img"
                src={previewFile.url}
                alt={previewFile.name}
              />
            )}
          </div>
        </div>
      )}

      {toast && <div className="media-toast">{toast}</div>}
    </>
  );
}
