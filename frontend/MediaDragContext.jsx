// src/pages/media/MediaDragContext.jsx
import React, { createContext, useContext, useState } from "react";

const MediaDragContext = createContext(null);

export function MediaDragProvider({ children }) {
  const [dragItemId, setDragItemId] = useState(null);

  return (
    <MediaDragContext.Provider value={{ dragItemId, setDragItemId }}>
      {children}
    </MediaDragContext.Provider>
  );
}

export function useMediaDrag() {
  const ctx = useContext(MediaDragContext);
  if (!ctx) {
    throw new Error("useMediaDrag must be used within MediaDragProvider");
  }
  return ctx;
}
