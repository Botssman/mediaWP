// src/dragContext.js

// что сейчас тащим: 'file' | 'folder' | 'mixed' | null
export let dragKind = null;

// массив ID файлов
export let dragFileIds = [];

// массив ID папок
export let dragFolderIds = [];

// helper для установки
export function setDragContext({ kind, fileIds = [], folderIds = [] }) {
  dragKind = kind;
  dragFileIds = fileIds;
  dragFolderIds = folderIds;
}

// очистка (по желанию, можно дергать на dragend/drop)
export function resetDragContext() {
  dragKind = null;
  dragFileIds = [];
  dragFolderIds = [];
}
