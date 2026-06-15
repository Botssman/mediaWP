import React from "react";
import { createRoot } from "react-dom/client";
import MediaLibraryPage from "./MediaLibraryPage.jsx";

document.addEventListener("DOMContentLoaded", () => {
  const el = document.getElementById("media-on-target-root");
  if (!el) return;
  const root = createRoot(el);
  root.render(<MediaLibraryPage />);
});
