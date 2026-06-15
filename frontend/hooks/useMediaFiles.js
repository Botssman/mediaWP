// src/pages/media/hooks/useMediaFiles.js
import {
  renameFileApi,
  deleteFileApi,
  bulkDeleteFilesApi,
  moveItemToFolder,
} from "../mediaApi";

export function isDocumentType(t) {
  return ["pdf", "word", "excel", "powerpoint"].includes(t);
}

export function useMediaFiles({
  files,
  setFiles,
  selectedIds,
  setSelectedIds,
  setLastSelectedIndex,
  loadMedia,
  page,
  perPage,
}) {
  const handleRenameFile = async (file, newName) => {
    if (!file || !file.id) return;

    const trimmed = (newName || "").trim();
    if (!trimmed) {
      alert("Имя файла не может быть пустым");
      return;
    }

    try {
      await renameFileApi({ fileId: file.id, name: trimmed });

      setFiles((prev) =>
        prev.map((f) => (f.id === file.id ? { ...f, name: trimmed } : f))
      );
    } catch (e) {
      alert(e.message || "Ошибка сети при переименовании файла");
    }
  };

  // ВАЖНО: НИКАКОГО window.confirm здесь — только фактическое удаление
  const handleDeleteFile = async (file) => {
    if (!file || !file.id) return;

    try {
      await deleteFileApi({ fileId: file.id });

      setFiles((prev) => prev.filter((f) => f.id !== file.id));
      setSelectedIds((prev) => prev.filter((id) => id !== file.id));
    } catch (e) {
      alert(e.message || "Ошибка сети при удалении файла");
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;

    const count = selectedIds.length;
    const ok = window.confirm(
      `Удалить ${count} выбранных файла(ов)? Это действие нельзя отменить.`
    );
    if (!ok) return;

    try {
      const fileIds = files
        .filter((f) => selectedIds.includes(f.id))
        .map((f) => f.id);

      await bulkDeleteFilesApi({ fileIds });

      setFiles((prev) => prev.filter((f) => !selectedIds.includes(f.id)));
      setSelectedIds([]);
      setLastSelectedIndex(null);
    } catch (e) {
      alert(e.message || "Ошибка при массовом удалении файлов");
    }
  };

  const handleMoveSelectedToFolder = async ({ targetFolderId }) => {
    if (!selectedIds.length) return;

    const folderText =
      targetFolderId == null ? "в корень" : `в папку ID ${targetFolderId}`;
    const ok = window.confirm(
      `Переместить ${selectedIds.length} элементов ${folderText}?`
    );
    if (!ok) return;

    try {
      for (const id of selectedIds) {
        const isFile = files.some((f) => f.id === id);
        if (!isFile) continue;

        try {
          await moveItemToFolder({ itemId: id, folderId: targetFolderId });
        } catch (e) {
          // пропускаем проблемные элементы
        }
      }

      loadMedia(page, perPage);
    } catch (e) {
      alert("Ошибка при перемещении файлов");
    }
  };

  return {
    handleRenameFile,
    handleDeleteFile,
    handleBulkDelete,
    handleMoveSelectedToFolder,
  };
}
