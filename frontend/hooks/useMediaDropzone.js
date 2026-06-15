// src/pages/media/hooks/useMediaDropzone.js
import { useState, useEffect, useRef } from "react";

export function useMediaDropzone({ handleUploadFiles, rootElement = null }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  // если передали rootElement — вешаем на него, если нет — на body
  const host = rootElement || document.body;

  useEffect(() => {
    const hasRealFiles = (e) =>
      e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0;

    const onDragOver = (e) => {
      if (!hasRealFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(true);
    };

    const onDragLeave = (e) => {
      if (!hasRealFiles(e)) return;

      // чтобы не прерывать дроп из‑за случайного вылета мыши
      // делаем простой приём: если курсор вышел из окна, то точно убираем overlay
      const isInWindow =
        e.relatedTarget === null ||
        e.relatedTarget === document.documentElement;

      if (!isInWindow) return;

      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
    };

    const onDrop = (e) => {
      if (!hasRealFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);

      const dt = e.dataTransfer;
      if (!dt || !dt.files || dt.files.length === 0) return;

      handleUploadFiles(dt.files);
    };

    host.addEventListener("dragover", onDragOver);
    host.addEventListener("dragleave", onDragLeave);
    host.addEventListener("drop", onDrop);

    return () => {
      host.removeEventListener("dragover", onDragOver);
      host.removeEventListener("dragleave", onDragLeave);
      host.removeEventListener("drop", onDrop);
    };
  }, [handleUploadFiles, host]);

  const handleUploadButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return {
    isDragOver,
    fileInputRef,
    handleUploadButtonClick,
  };
}
