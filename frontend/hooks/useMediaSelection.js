// src/pages/media/hooks/useMediaSelection.js
import { useState } from "react";

export function useMediaSelection({
  initialSelectedIds = [],
  getVisibleItems,
}) {
  const [selectedIds, setSelectedIds] = useState(initialSelectedIds);
  const [lastSelectedIndex, setLastSelectedIndex] = useState(null);

  const hasSelection = selectedIds.length > 0;

  const handleItemClickSelect = (id, index, options = {}) => {
    const { shiftKey = false, metaKey = false, ctrlKey = false } = options;

    setSelectedIds((prev) => {
      if (metaKey || ctrlKey) {
        const exists = prev.includes(id);
        return exists ? prev.filter((x) => x !== id) : [...prev, id];
      }

      if (shiftKey && lastSelectedIndex != null) {
        const visibleItems = getVisibleItems();
        const min = Math.min(lastSelectedIndex, index);
        const max = Math.max(lastSelectedIndex, index);

        const idsInRange = visibleItems
          .slice(min, max + 1)
          .map((item) => item.id);
        const set = new Set([...prev, ...idsInRange]);
        return Array.from(set);
      }

      // базовый single-select
      return [id];
    });

    // смещаем базу только если НЕ нажали Shift
    if (!shiftKey) {
      setLastSelectedIndex(index);
    }
  };

  // Выбрать все видимые элементы (по getVisibleItems)
  const handleSelectAll = () => {
    const visibleItems = getVisibleItems() || [];
    const allIds = visibleItems.map((item) => item.id);

    setSelectedIds(allIds);
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
    setLastSelectedIndex(null);
  };

  return {
    selectedIds,
    setSelectedIds,
    lastSelectedIndex,
    setLastSelectedIndex,
    hasSelection,
    handleItemClickSelect,
    handleSelectAll,
    handleClearSelection,
  };
}
