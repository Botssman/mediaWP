// src/pages/media/hooks/useMediaPagination.js
import { useCallback, useEffect, useMemo, useState } from "react";

export function useMediaPagination({ initialPerPage = 42, search = "" } = {}) {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(initialPerPage);
  const [totalCount, setTotalCount] = useState(0);
  const [grandTotal, setGrandTotal] = useState(0);

  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [currentFolder, setCurrentFolder] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadMedia = useCallback(
    async (nextPage, nextPerPage, folderId = null) => {
      const pageToLoad = nextPage ?? 1;
      const perPageToLoad = nextPerPage ?? initialPerPage;

      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();
        params.set("page", String(pageToLoad));
        params.set("perPage", String(perPageToLoad));

        const q = (search || "").trim();

        // если есть строка поиска — глобальный поиск, не ограничиваем папкой
        if (!q && folderId != null) {
          params.set("folderId", String(folderId));
        }

        if (q) {
          params.set("search", q);
        }

        const baseUrl =
          window.MediaOnTarget?.restUrl || "/wp-json/media-on-target/v1/";

        const res = await fetch(
          baseUrl +
            "items" +
            (params.toString() ? `?${params.toString()}` : ""),
          {
            credentials: "include",
            headers: {
              "X-WP-Nonce": window.MediaOnTarget?.nonce || "",
            },
          }
        );

        const data = await res.json();
        if (!res.ok || !data.ok) {
          setError(data.message || data.error || "Не удалось загрузить медиа");
          return;
        }

        setFolders(data.folders || []);
        setFiles(data.files || []);
        setCurrentFolderId(data.folderId ?? null);
        setCurrentFolder(data.currentFolder || null);

        const newPage =
          typeof data.page === "number" && data.page > 0
            ? data.page
            : pageToLoad;
        const newPerPage =
          typeof data.perPage === "number" && data.perPage > 0
            ? data.perPage
            : perPageToLoad;

        setPage(newPage);
        setPerPage(newPerPage);

        setTotalCount(
          typeof data.total === "number"
            ? data.total
            : Array.isArray(data.files)
            ? data.files.length
            : 0
        );

        setGrandTotal(
          typeof data.grandTotal === "number" ? data.grandTotal : 0
        );
      } catch (e) {
        setError("Ошибка сети при загрузке медиа");
      } finally {
        setLoading(false);
      }
    },
    [initialPerPage, search]
  );

  // начальная загрузка / обновление при смене поиска
  useEffect(() => {
    setPage(1);
    loadMedia(1, initialPerPage, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPerPage, search]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalCount / perPage)),
    [totalCount, perPage]
  );

  const handlePageChange = (nextPage) => {
    if (nextPage === page || nextPage < 1) return;
    if (nextPage > totalPages) return;

    const q = (search || "").trim();
    // при поиске листаем глобальный результат, папка не важна
    if (q) {
      loadMedia(nextPage, perPage, null);
    } else {
      loadMedia(nextPage, perPage, currentFolderId);
    }
  };

  const handlePerPageChange = (nextPerPage) => {
    if (nextPerPage === perPage) return;

    setPerPage(nextPerPage);
    setPage(1);

    const q = (search || "").trim();
    if (q) {
      loadMedia(1, nextPerPage, null);
    } else {
      loadMedia(1, nextPerPage, currentFolderId);
    }
  };

  return {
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
  };
}
