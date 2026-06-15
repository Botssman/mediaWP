// src/pages/media/hooks/useMediaFolders.js
import { createFolder, renameFolderApi, deleteFolderApi } from "../mediaApi";

export function useMediaFolders({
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
}) {
  const handleOpenFolder = (folderId) => {
    const targetId = folderId ?? null;

    setCurrentFolderId(targetId);
    setSelectedIds([]);
    setLastSelectedIndex(null);

    loadMedia(1, perPage, targetId);
  };

  const handleGoUp = () => {
    if (!currentFolder) {
      setCurrentFolderId(null);
      setSelectedIds([]);
      setLastSelectedIndex(null);
      loadMedia(1, perPage, null);
      return;
    }

    const parentId = currentFolder.parentId ?? null;

    setCurrentFolderId(parentId);
    setSelectedIds([]);
    setLastSelectedIndex(null);

    loadMedia(1, perPage, parentId);
  };

  // Создать папку в текущей папке (кнопка в тулбаре)
  const handleCreateFolder = async () => {
    const name = window.prompt("Имя новой папки:");
    if (!name) return;

    try {
      await createFolder({ name, parentId: currentFolderId });
      // перезагружаем текущую папку
      loadMedia(page, perPage, currentFolderId);
    } catch (e) {
      alert(e.message || "Ошибка сети при создании папки");
    }
  };

  // Создать подпапку (кнопка на конкретной папке в сайдбаре)
  const handleCreateSubfolder = async (parentId) => {
    const name = window.prompt("Имя новой подпапки:");
    if (!name) return;

    try {
      await createFolder({ name, parentId });
      // если мы сейчас внутри этой папки — обновим текущий список
      const reloadId = currentFolderId ?? null;
      loadMedia(page, perPage, reloadId);
    } catch (e) {
      alert(e.message || "Ошибка сети при создании подпапки");
    }
  };

  const handleRenameFolder = async (folderId) => {
    if (!folderId) return;

    const folder = folders.find((f) => f.id === folderId);
    const name = window.prompt("Новое имя папки:", folder?.name || "");

    const trimmed = (name || "").trim();
    if (!trimmed) {
      alert("Имя папки не может быть пустым");
      return;
    }

    try {
      await renameFolderApi({ folderId, name: trimmed });

      setFolders((prev) =>
        prev.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f))
      );
    } catch (e) {
      alert(e.message || "Ошибка сети при переименовании папки");
    }
  };

  const handleDeleteFolder = async (folderId) => {
    if (!folderId) return;

    const ok = window.confirm("Удалить эту папку? Папка должна быть пустой.");
    if (!ok) return;

    try {
      await deleteFolderApi({ folderId });

      setFolders((prev) => prev.filter((f) => f.id !== folderId));
      setSelectedIds((prev) => prev.filter((id) => id !== folderId));
    } catch (e) {
      alert(e.message || "Ошибка сети при удалении папки");
    }
  };

  const allFoldersForMove = [{ id: null, name: "Корень" }, ...folders];

  return {
    handleOpenFolder,
    handleGoUp,
    handleCreateFolder,
    handleCreateSubfolder,
    handleRenameFolder,
    handleDeleteFolder,
    allFoldersForMove,
  };
}
