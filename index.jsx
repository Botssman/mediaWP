// src/wp-plugin/index.jsx
import React from "react";
import { createRoot } from "react-dom/client";
import MediaLibraryPage from "../pages/media/MediaLibrary.jsx";

export function mountMediaLibrary(el, props = {}) {
  const root = createRoot(el);
  root.render(<MediaLibraryPage {...props} />);
  return root;
}