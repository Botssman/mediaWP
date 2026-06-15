// pickerConfig.js

/** Читаем режим и возможность множественного выбора из DOM */
export function getPickerConfig() {
  if (typeof document === "undefined") {
    return { mode: "", multiple: false };
  }
  const root = document.getElementById("media-on-target-root");
  return {
    mode: root?.getAttribute("data-mot-mode") || "",
    multiple: root?.getAttribute("data-mot-multiple") === "1",
  };
}

// MOT: читаем уже выбранные ID из URL (?mot_selected=1,2,3)
export function getPreselectedIdsFromUrl() {
  if (typeof window === "undefined") return [];
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("mot_selected") || "";
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "")
    .map((s) => parseInt(s, 10))
    .filter((n) => !Number.isNaN(n));
}