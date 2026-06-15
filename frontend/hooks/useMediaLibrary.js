// src/pages/media/hooks/useMediaLibrary.js
import { useEffect, useMemo, useState } from "react";
import { getPickerConfig, getPreselectedIdsFromUrl } from "../pickerConfig";
import { useMediaFolders } from "./useMediaFolders";
import { useMediaPagination } from "./useMediaPagination";
import { usePickerActions } from "./usePickerActions";
import { useMediaSelection } from "./useMediaSelection";
import { useMediaFiles, isDocumentType } from "./useMediaFiles";

const { mode: MOT_MODE, multiple: PICKER_MULTIPLE } = getPickerConfig();
const IS_PICKER = MOT_MODE === "picker";
const PRESELECTED_IDS = getPreselectedIdsFromUrl();

async function uploadFilesToWordPress(files, wantWebp = false) {
  const filesArray = Array.from(files || []);
  const uploaded = [];

  if (filesArray.length === 0) return uploaded;

  const baseRest =
    window.wpApiSettings?.root || `${window.location.origin}/wp-json/`;

  let mediaUrl = baseRest.replace(/\/$/, "") + "/wp/v2/media";

  if (wantWebp) {
    const hasQuery = mediaUrl.includes("?");
    mediaUrl += (hasQuery ? "&" : "?") + "mot_convert_webp=1";
  }

  for (const file of filesArray) {
    const formData = new FormData();
    formData.append("file", file, file.name);

    try {
      const res = await fetch(mediaUrl, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-WP-Nonce":
            window.wpApiSettings?.nonce || window.MediaOnTarget?.nonce || "",
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        continue;
      }

      uploaded.push(data);
    } catch (e) {}
  }

  return uploaded;
}

export function useMediaLibrary() {
  const [view, setView] = useState("grid");
  const [filterType, setFilterType] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("date_desc");

  const [storage, setStorage] = useState({
    used: 0,
    total: 0,
    loaded: false,
  });

  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [moveTargetFolderId, setMoveTargetFolderId] = useState(null);

  const [pendingFiles, setPendingFiles] = useState(null);
  const [showWebpModal, setShowWebpModal] = useState(false);
  const [convertToWebp, setConvertToWebp] = useState(true);

  const {
    page,
    perPage,
    totalCount,
    grandTotal,
    totalPages,
    loading,
    error,
    folders,
    files,
    currentFolderId,
    currentFolder,
    loadMedia,
    setFolders,
    setFiles,
    setCurrentFolderId,
    setCurrentFolder,
    handlePageChange,
    handlePerPageChange,
  } = useMediaPagination({ initialPerPage: 42, search });

  useEffect(() => {
    let cancelled = false;

    const loadStorage = async () => {
      try {
        const baseRest =
          window.MediaOnTarget?.restUrl || "/wp-json/media-on-target/v1/";
        const res = await fetch(baseRest + "storage", {
          credentials: "include",
          headers: {
            "X-WP-Nonce": window.MediaOnTarget?.nonce || "",
          },
        });

        const data = await res.json();

        if (!res.ok || !data.ok) {
          return;
        }

        if (cancelled) return;

        setStorage({
          used: typeof data.used === "number" ? data.used : 0,
          total: typeof data.total === "number" ? data.total : 0,
          loaded: true,
        });
      } catch (e) {}
    };

    loadStorage();

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    let folderList = folders.filter(
      (f) => (f.parentId ?? null) === (currentFolderId ?? null)
    );

    let fileList = files;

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

  const fileItems = useMemo(
    () =>
      Array.isArray(visibleItems)
        ? visibleItems.filter((item) => item._type === "file")
        : [],
    [visibleItems]
  );

  const {
    selectedIds,
    setSelectedIds,
    lastSelectedIndex,
    setLastSelectedIndex,
    hasSelection,
    handleItemClickSelect,
    handleSelectAll,
    handleClearSelection,
  } = useMediaSelection({
    initialSelectedIds: IS_PICKER && PICKER_MULTIPLE ? PRESELECTED_IDS : [],
    getVisibleItems: () => fileItems,
  });

  const {
    handleRenameFile,
    handleDeleteFile,
    handleBulkDelete,
    handleMoveSelectedToFolder,
  } = useMediaFiles({
    files,
    setFiles,
    selectedIds,
    setSelectedIds,
    setLastSelectedIndex,
    loadMedia,
    page,
    perPage,
  });

  const {
    IS_PICKER: IS_PICKER_HOOK,
    PICKER_MULTIPLE: PICKER_MULTIPLE_HOOK,
    PRESELECTED_IDS: PRESELECTED_IDS_HOOK,
    handleChooseFileForParentSingle,
    handleSubmitMultipleToParent,
  } = usePickerActions({ files, selectedIds, setSelectedIds });

  useEffect(() => {
    if (!IS_PICKER_HOOK || !PICKER_MULTIPLE_HOOK) return;
    if (!PRESELECTED_IDS_HOOK.length) return;

    setSelectedIds((prev) => {
      const set = new Set(prev);
      PRESELECTED_IDS_HOOK.forEach((id) => set.add(id));
      return Array.from(set);
    });
  }, [
    IS_PICKER_HOOK,
    PICKER_MULTIPLE_HOOK,
    PRESELECTED_IDS_HOOK,
    setSelectedIds,
  ]);

  const {
    handleOpenFolder,
    handleGoUp,
    handleCreateFolder,
    handleCreateSubfolder,
    handleRenameFolder,
    handleDeleteFolder,
    allFoldersForMove,
  } = useMediaFolders({
    folders,
    setFolders,
    currentFolder,
    currentFolderId,
    setCurrentFolderId,
    loadMedia,
    page,
    perPage,
    setSelectedIds,
    setLastSelectedIndex,
  });

  const formatStorage = (bytes) => {
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} ГБ`;
    if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} МБ`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
    return `${bytes} Б`;
  };

  const storageUsedText = formatStorage(storage.used);
  const storageTotalText = formatStorage(storage.total);
  const storagePercent =
    storage.total > 0 ? Math.min(100, (storage.used / storage.total) * 100) : 0;

  const handlePreviewFile = (file) => {};

  const handleCopyFileUrl = (file) => {
    if (!file || !file.url) return;
    const text = file.url;

    try {
      const hasClipboardApi =
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function";

      if (hasClipboardApi) {
        navigator.clipboard.writeText(text).catch(() => {
          fallbackCopyText(text);
        });
      } else {
        fallbackCopyText(text);
      }
    } catch {
      fallbackCopyText(text);
    }
  };

  function fallbackCopyText(text) {
    try {
      const input = document.createElement("input");
      input.type = "text";
      input.value = text;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.left = "-9999px";
      input.style.top = "0";

      document.body.appendChild(input);
      input.focus();
      input.select();

      const successful = document.execCommand("copy");
      if (!successful) {
        window.prompt("Скопируйте ссылку вручную: Ctrl+C, Enter", text);
      }

      document.body.removeChild(input);
    } catch {
      window.prompt("Скопируйте ссылку вручную: Ctrl+C, Enter", text);
    }
  }

  const handleOpenMoveDialog = () => {
    if (selectedIds.length === 0) {
      return;
    }
    setMoveTargetFolderId(currentFolderId ?? null);
    setMoveDialogOpen(true);
  };

  const handleConfirmMoveToTargetFolder = async () => {
    if (selectedIds.length === 0) {
      setMoveDialogOpen(false);
      return;
    }

    await handleMoveSelectedToFolder({
      targetFolderId: moveTargetFolderId ?? null,
    });

    setMoveDialogOpen(false);
  };

  const handleCloseMoveDialog = () => {
    setMoveDialogOpen(false);
  };

  const doUploadFiles = async (fileList, wantWebp) => {
    const filesArray = Array.from(fileList || []);
    if (filesArray.length === 0) return;

    try {
      const uploaded = await uploadFilesToWordPress(filesArray, wantWebp);

      if (!uploaded.length) {
        alert("Не удалось загрузить файлы");
        return;
      }

      if (currentFolderId != null) {
        const baseUrl =
          window.MediaOnTarget?.restUrl || "/wp-json/media-on-target/v1/";

        for (const item of uploaded) {
          const id = item.id;
          try {
            const res = await fetch(`${baseUrl}items/${id}/move`, {
              method: "POST",
              credentials: "include",
              headers: {
                "Content-Type": "application/json",
                "X-WP-Nonce": window.MediaOnTarget?.nonce || "",
              },
              body: JSON.stringify({
                folderId: currentFolderId,
              }),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
              continue;
            }
          } catch (e) {}
        }
      }

      loadMedia(page, perPage);
    } catch (e) {
      alert("Ошибка при загрузке файлов");
    }
  };

  const handleUploadFiles = (fileList) => {
    const filesArray = Array.from(fileList || []);
    if (filesArray.length === 0) return;

    const hasConvertible = filesArray.some((f) =>
      /image\/jpe?g|image\/png/i.test(f.type)
    );

    if (hasConvertible) {
      setPendingFiles(filesArray);
      setShowWebpModal(true);
    } else {
      doUploadFiles(filesArray, false);
    }
  };

  const handleConfirmWebpModal = () => {
    const files = pendingFiles;
    setShowWebpModal(false);
    setPendingFiles(null);
    if (files && files.length > 0) {
      doUploadFiles(files, convertToWebp);
    }
  };

  const handleSkipWebpModal = () => {
    const files = pendingFiles;
    setShowWebpModal(false);
    setPendingFiles(null);
    if (files && files.length > 0) {
      doUploadFiles(files, false);
    }
  };

  useEffect(() => {
    if (!IS_PICKER_HOOK || !PICKER_MULTIPLE_HOOK) return;

    const handler = (e) => {
      if (e.key === "Enter") {
        if (!selectedIds.length) return;
        e.preventDefault();
        e.stopPropagation();
        handleSubmitMultipleToParent();
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    IS_PICKER_HOOK,
    PICKER_MULTIPLE_HOOK,
    selectedIds,
    handleSubmitMultipleToParent,
  ]);

  const handleMoveItem = async (idsOrSingle, targetFolderId) => {
    if (!idsOrSingle || targetFolderId === undefined) return;

    const ids = Array.isArray(idsOrSingle) ? idsOrSingle : [idsOrSingle];
    if (ids.length === 0) return;

    const baseUrl =
      window.MediaOnTarget?.restUrl || "/wp-json/media-on-target/v1/";

    const foldersById = new Map((folders || []).map((f) => [Number(f.id), f]));

    const isFolderId = (id) => {
      const num = Number(id);
      return foldersById.has(num);
    };

    const isDescendantFolder = (folderId, possibleAncestorId) => {
      const start = Number(folderId);
      const ancestor = Number(possibleAncestorId);
      if (!foldersById.has(start) || !foldersById.has(ancestor)) return false;

      let current = start;
      const guard = 1000;
      let i = 0;

      while (current != null && i < guard) {
        if (current === ancestor) return true;
        const f = foldersById.get(current);
        if (!f) break;
        current =
          f.parentId === null || f.parentId === undefined
            ? null
            : Number(f.parentId);
        i++;
      }
      return false;
    };

    const fileIds = [];
    const folderIds = [];

    ids.forEach((id) => {
      if (isFolderId(id)) {
        folderIds.push(Number(id));
      } else {
        fileIds.push(Number(id));
      }
    });

    if (fileIds.length === 0 && folderIds.length === 0) return;

    try {
      for (const fileId of fileIds) {
        const res = await fetch(`${baseUrl}items/${fileId}/move`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": window.MediaOnTarget?.nonce || "",
          },
          body: JSON.stringify({
            folderId: targetFolderId,
          }),
        });

        const data = await res.json();

        if (!res.ok || !data?.ok) {
          alert(`Не удалось переместить файл ID ${fileId}`);
          return;
        }
      }

      for (const folderId of folderIds) {
        if (
          targetFolderId != null &&
          isDescendantFolder(targetFolderId, folderId)
        ) {
          alert(
            `Нельзя переместить папку ID ${folderId} внутрь самой себя или её подпапки`
          );
          continue;
        }

        const res = await fetch(`${baseUrl}folders/${folderId}/move`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": window.MediaOnTarget?.nonce || "",
          },
          body: JSON.stringify({
            parentId: targetFolderId,
          }),
        });

        const data = await res.json();

        if (!res.ok || !data?.ok) {
          alert(`Не удалось переместить папку ID ${folderId}`);
          return;
        }
      }

      await loadMedia(page, perPage);

      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } catch (e) {
      alert("Ошибка сети при перемещении файлов/папок");
    }
  };

  return {
    IS_PICKER: IS_PICKER_HOOK,
    PICKER_MULTIPLE: PICKER_MULTIPLE_HOOK,

    view,
    filterType,
    search,
    sort,
    selectedIds,
    currentFolderId,
    currentFolder,
    folders,
    files,
    loading,
    error,
    page,
    perPage,
    totalCount,
    grandTotal,
    storage,
    moveDialogOpen,
    moveTargetFolderId,
    pendingFiles,
    showWebpModal,
    convertToWebp,
    storageUsedText,
    storageTotalText,
    storagePercent,
    hasSelection,
    totalPages,
    allFoldersForMove,
    visibleItems,
    fileItems,

    setView,
    setFilterType,
    setSearch,
    setSort,
    setConvertToWebp,
    setShowWebpModal,
    setPendingFiles,
    setMoveDialogOpen,
    setMoveTargetFolderId,

    handleOpenFolder,
    handleGoUp,
    handleItemClickSelect,
    handleSelectAll,
    handleClearSelection,
    handlePreviewFile,
    handleCopyFileUrl,
    handleOpenMoveDialog,
    handleConfirmMoveToTargetFolder,
    handleCloseMoveDialog,
    handleCreateFolder,
    handleCreateSubfolder,
    handleRenameFolder,
    handleDeleteFolder,
    handleRenameFile,
    handleDeleteFile,
    handleBulkDelete,
    handleUploadFiles,
    handleChooseFileForParentSingle,
    handleSubmitMultipleToParent,
    handlePageChange,
    handlePerPageChange,
    handleConfirmWebpModal,
    handleSkipWebpModal,
    handleMoveItem,
  };
}
