// src/pages/media/uploadFilesToWordPress.js

/**
 * Загрузка нескольких файлов в стандартную WP медиатеку через wp/v2/media
 */
export async function uploadFilesToWordPress(files, wantWebp = false) {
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
    } catch (e) {
      // игнорируем сетевые ошибки по отдельным файлам
    }
  }

  return uploaded;
}
