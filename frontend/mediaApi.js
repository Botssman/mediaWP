// frontend/mediaApi.js

const baseUrl = window.MediaOnTarget?.restUrl || "/wp-json/media-on-target/v1/";
const nonce = window.MediaOnTarget?.nonce || "";

// общая обёртка для JSON-запросов
async function fetchJson(url, config = {}) {
  const res = await fetch(url, {
    credentials: "include",
    headers: {
      "X-WP-Nonce": nonce,
      "Content-Type": "application/json",
      ...(config.headers || {}),
    },
    ...config,
  });

  const data = await res.json();
  return { res, data };
}

/**
 * Загрузить медиа (файлы + папки) с пагинацией
 */
export async function fetchMediaApi({ page, perPage }) {
  const params = new URLSearchParams();
  if (page != null) params.set("page", String(page));
  if (perPage != null) params.set("perPage", String(perPage));

  const url =
    baseUrl + "items" + (params.toString() ? `?${params.toString()}` : "");

  const { res, data } = await fetchJson(url, { method: "GET" });

  if (!res.ok || !data.ok) {
    throw new Error(data.message || data.error || "Не удалось загрузить медиа");
  }

  return data;
}

/**
 * Создать папку
 */
export async function createFolder({ name, parentId }) {
  const { res, data } = await fetchJson(baseUrl + "folders", {
    method: "POST",
    body: JSON.stringify({
      name,
      parentId,
    }),
  });

  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Не удалось создать папку");
  }

  return data;
}

/**
 * Переименовать папку
 */
export async function renameFolderApi({ folderId, name }) {
  const { res, data } = await fetchJson(
    `${baseUrl}folders/${folderId}/rename`,
    {
      method: "POST",
      body: JSON.stringify({
        name,
      }),
    }
  );

  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Не удалось переименовать папку");
  }

  return data;
}

/**
 * Удалить папку
 */
export async function deleteFolderApi({ folderId }) {
  const { res, data } = await fetchJson(`${baseUrl}folders/${folderId}`, {
    method: "DELETE",
  });

  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Не удалось удалить папку");
  }

  return data;
}

/**
 * Переименовать файл
 */
export async function renameFileApi({ fileId, name }) {
  const { res, data } = await fetchJson(`${baseUrl}items/${fileId}/rename`, {
    method: "POST",
    body: JSON.stringify({
      name,
    }),
  });

  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Не удалось переименовать файл");
  }

  return data;
}

/**
 * Удалить файл
 */
export async function deleteFileApi({ fileId }) {
  const { res, data } = await fetchJson(`${baseUrl}items/${fileId}`, {
    method: "DELETE",
  });

  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Не удалось удалить файл");
  }

  return data;
}

/**
 * Массовое удаление файлов
 */
export async function bulkDeleteFilesApi({ fileIds }) {
  // если API не поддерживает bulk-эндпоинт, делаем по одному
  for (const id of fileIds) {
    await deleteFileApi({ fileId: id });
  }
}

/**
 * Переместить файл/элемент в папку
 */
export async function moveItemToFolder({ itemId, folderId }) {
  const { res, data } = await fetchJson(`${baseUrl}items/${itemId}/move`, {
    method: "POST",
    body: JSON.stringify({
      folderId,
    }),
  });

  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Не удалось переместить элемент");
  }

  return data;
}

/**
 * НОВОЕ: обновить alt / title / caption / description файла
 * POST /items/{id}/meta
 */
export async function updateFileMetaApi({
  fileId,
  alt,
  title,
  caption,
  description,
}) {
  const { res, data } = await fetchJson(`${baseUrl}items/${fileId}/meta`, {
    method: "POST",
    body: JSON.stringify({
      alt,
      title,
      caption,
      description,
    }),
  });

  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Не удалось обновить метаданные файла");
  }

  return data;
}
