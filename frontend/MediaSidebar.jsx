// src/pages/media/MediaSidebar.jsx
import React, { useState, useMemo } from "react";
import "./MediaSidebar.css";
import { dragItemIds } from "./MediaGrid.jsx"; // читаем массив id перетаскиваемых файлов

export function MediaSidebar({
  folders = [], // плоский список с parentId
  currentFolderId = null,
  totalFiles = 0,
  storageText,
  storagePercent,
  onNavigateRoot,
  onNavigateFolder,
  onCreateFolder,
  onCreateSubfolder,
  onRenameFolder,
  onDeleteFolder,
  onMoveItem, // (fileIdsOrSingle, folderId|null)
}) {
  // строка поиска по папкам
  const [folderSearch, setFolderSearch] = useState("");

  // базовое дерево из плоского списка
  const tree = useMemo(() => buildFolderTree(folders), [folders]);

  // фильтр по поиску: ищем по имени, включая подпапки
  const filteredTree = useMemo(() => {
    const term = folderSearch.trim().toLowerCase();
    if (!term) return tree;
    return filterTreeByName(tree, term);
  }, [tree, folderSearch]);

  // управляемые развёрнутые узлы
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [dragOverFolderId, setDragOverFolderId] = useState(null);

  const toggleExpanded = (id) => {
    const numericId = Number(id);
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(numericId)) {
        next.delete(numericId);
      } else {
        next.add(numericId);
      }
      return next;
    });
  };

  // при поиске автоматически раскрываем путь к найденным папкам
  const autoExpandedIds = useMemo(() => {
    const term = folderSearch.trim().toLowerCase();
    if (!term) return null; // без поиска — используем обычный expandedIds

    return collectExpandedIdsForMatches(folders, term);
  }, [folders, folderSearch]);

  // какой набор expanded использовать при рендере
  const effectiveExpandedIds = autoExpandedIds || expandedIds;

  // drop в корень ("Все файлы")
  const handleRootDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverFolderId(null);
  };

  const handleRootDrop = (e) => {
    e.preventDefault();
    setDragOverFolderId(null);
    if (!dragItemIds || dragItemIds.length === 0 || !onMoveItem) return;
    // передаём массив ID и null как "корень"
    onMoveItem(dragItemIds, null);
  };

  return (
    <aside className="media-sidebar" id="mediaSidebar">
      <div className="sidebar-header">
        <span className="sidebar-header__title">Папки</span>
        <button
          className="sidebar-add"
          type="button"
          onClick={onCreateFolder}
          title="Создать папку"
        >
          Создать папку
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      <div className="sidebar-search">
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
          placeholder="Поиск папок..."
          value={folderSearch}
          onChange={(e) => setFolderSearch(e.target.value)}
        />
      </div>

      <div className="sidebar-list" id="sidebarList">
        {/* Корень / Все файлы */}
        <button
          type="button"
          className={
            "sidebar-folder" +
            (currentFolderId == null ? " sidebar-folder--active" : "") +
            (dragOverFolderId === null ? " sidebar-folder--drag-over" : "")
          }
          onClick={onNavigateRoot}
          onDragOver={handleRootDragOver}
          onDrop={handleRootDrop}
        >
          <span className="sidebar-folder__name">Все файлы папки</span>
          <span className="sidebar-item__count">{totalFiles}</span>
        </button>

        {/* дерево папок (с учётом поиска и автодистанции) */}
        {filteredTree.map((node) => (
          <SidebarFolderNode
            key={node.id}
            node={node}
            level={0}
            currentFolderId={currentFolderId}
            expandedIds={effectiveExpandedIds}
            onToggleExpand={toggleExpanded}
            onNavigateFolder={onNavigateFolder}
            onCreateSubfolder={onCreateSubfolder}
            onRenameFolder={onRenameFolder}
            onDeleteFolder={onDeleteFolder}
            dragOverFolderId={dragOverFolderId}
            setDragOverFolderId={setDragOverFolderId}
            onMoveItem={onMoveItem}
          />
        ))}
      </div>

      <div className="sidebar-storage">
        <div className="sidebar-storage__label">
          <span>Хранилище</span>
          <span>{storageText}</span>
        </div>
        <div className="sidebar-storage__bar">
          <div
            className="sidebar-storage__fill"
            style={{ width: `${storagePercent}%` }}
          />
        </div>
      </div>
    </aside>
  );
}

// node: { id, name, count, children }
function SidebarFolderNode({
  node,
  level,
  currentFolderId,
  expandedIds,
  onToggleExpand,
  onNavigateFolder,
  onCreateSubfolder,
  onRenameFolder,
  onDeleteFolder,
  dragOverFolderId,
  setDragOverFolderId,
  onMoveItem,
}) {
  const hasChildren = node.children && node.children.length > 0;
  const isExpanded = hasChildren && expandedIds.has(node.id);
  const isActive = Number(currentFolderId) === node.id;

  const [menuOpen, setMenuOpen] = useState(false);

  const indentStyle = {
    paddingLeft: `${8 + level * 10}px`,
  };

  const handleRowClick = () => {
    onNavigateFolder(node.id);
  };

  const handleToggleClick = (e) => {
    e.stopPropagation();
    if (!hasChildren) return;
    onToggleExpand(node.id);
  };

  const toggleMenu = (e) => {
    e.stopPropagation();
    setMenuOpen((prev) => !prev);
  };

  const closeMenu = () => {
    setMenuOpen(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverFolderId(node.id);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverFolderId(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation(); // важно для корректного выхода из дерева
    setDragOverFolderId(null);

    if (!dragItemIds || dragItemIds.length === 0 || !onMoveItem) return;

    // двигаем либо один, либо сразу несколько файлов/папок
    onMoveItem(dragItemIds, node.id);
  };

  // drag-start для папки: кладём id папки в dragItemIds
  const handleDragStart = (e) => {
    dragItemIds.length = 0;
    dragItemIds.push(node.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const isDragOver = dragOverFolderId === node.id;

  return (
    <div className="sidebar-node-wrapper">
      <div
        className={
          "sidebar-item" +
          (isActive ? " sidebar-item--active" : "") +
          (isDragOver ? " sidebar-item--drag-over" : "")
        }
        style={indentStyle}
        onClick={handleRowClick}
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="sidebar-item__icon sidebar-item__icon--folder">
          <svg
            className={
              hasChildren
                ? "sidebar-folder-icon sidebar-folder-icon--has-children"
                : "sidebar-folder-icon sidebar-folder-icon--no-children"
            }
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>

          {hasChildren && (
            <button
              type="button"
              className="sidebar-folder-toggle"
              onClick={handleToggleClick}
              title={isExpanded ? "Свернуть" : "Развернуть"}
            >
              <svg
                className="sidebar-folder-icon__child-marker"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <line x1="9" y1="12" x2="15" y2="12" />
                {!isExpanded && <line x1="12" y1="9" x2="12" y2="15" />}
              </svg>
            </button>
          )}
        </div>

        <span className="sidebar-item__name">{node.name}</span>
        <span className="sidebar-item__count">{node.count ?? 0}</span>

        {(onCreateSubfolder || onRenameFolder || onDeleteFolder) && (
          <div className="sidebar-item__more-wrapper">
            <button
              type="button"
              className="sidebar-item__more"
              title="Действия"
              onClick={toggleMenu}
            >
              <span />
              <span />
              <span />
            </button>

            {menuOpen && (
              <div
                className="sidebar-item__menu"
                onClick={(e) => e.stopPropagation()}
              >
                {onCreateSubfolder && (
                  <button
                    type="button"
                    className="sidebar-item__menu-item"
                    onClick={() => {
                      onCreateSubfolder(node.id);
                      closeMenu();
                    }}
                  >
                    Подпапка
                  </button>
                )}
                {onRenameFolder && (
                  <button
                    type="button"
                    className="sidebar-item__menu-item"
                    onClick={() => {
                      onRenameFolder(node.id);
                      closeMenu();
                    }}
                  >
                    Переименовать
                  </button>
                )}
                {onDeleteFolder && (
                  <button
                    type="button"
                    className="sidebar-item__menu-item sidebar-item__menu-item--del"
                    onClick={() => {
                      onDeleteFolder(node.id);
                      closeMenu();
                    }}
                  >
                    Удалить
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {hasChildren && isExpanded && (
        <div className="sidebar-children">
          {node.children.map((child) => (
            <SidebarFolderNode
              key={child.id}
              node={child}
              level={level + 1}
              currentFolderId={currentFolderId}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
              onNavigateFolder={onNavigateFolder}
              onCreateSubfolder={onCreateSubfolder}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              dragOverFolderId={dragOverFolderId}
              setDragOverFolderId={setDragOverFolderId}
              onMoveItem={onMoveItem}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// если у тебя folders = [{id, name, parentId, count}]
function buildFolderTree(list) {
  const byId = new Map();
  const roots = [];

  list.forEach((f) => {
    const id = Number(f.id);
    const parentId =
      f.parentId === null || f.parentId === undefined
        ? null
        : Number(f.parentId);

    byId.set(id, { ...f, id, parentId, children: [] });
  });

  list.forEach((f) => {
    const id = Number(f.id);
    const parentId =
      f.parentId === null || f.parentId === undefined
        ? null
        : Number(f.parentId);

    if (parentId == null) {
      roots.push(byId.get(id));
    } else {
      const parent = byId.get(parentId);
      if (parent) {
        parent.children.push(byId.get(id));
      } else {
        roots.push(byId.get(id));
      }
    }
  });

  return roots;
}

// рекурсивный фильтр дерева по имени (регистр игнорируется)
function filterTreeByName(tree, term) {
  const result = [];

  for (const node of tree) {
    const nameMatches =
      typeof node.name === "string" && node.name.toLowerCase().includes(term);

    let filteredChildren = [];
    if (node.children && node.children.length > 0) {
      filteredChildren = filterTreeByName(node.children, term);
    }

    // если совпала сама папка или кто-то в потомках — оставляем узел
    if (nameMatches || filteredChildren.length > 0) {
      result.push({
        ...node,
        children: filteredChildren,
      });
    }
  }

  return result;
}

// собираем id папок, которые нужно раскрыть при поиске (все родители найденных)
function collectExpandedIdsForMatches(folders, term) {
  const byId = new Map();
  folders.forEach((f) => {
    const id = Number(f.id);
    const parentId =
      f.parentId === null || f.parentId === undefined
        ? null
        : Number(f.parentId);
    byId.set(id, { id, name: f.name || "", parentId });
  });

  const expanded = new Set();

  folders.forEach((f) => {
    if (typeof f.name === "string" && f.name.toLowerCase().includes(term)) {
      // идём вверх по цепочке родителей и раскрываем всё
      let current = Number(f.parentId);
      let guard = 1000;
      while (current && guard-- > 0) {
        if (!byId.has(current)) break;
        expanded.add(current);
        const parent = byId.get(current);
        current =
          parent.parentId === null || parent.parentId === undefined
            ? null
            : Number(parent.parentId);
      }
    }
  });

  return expanded;
}
