import React, { useState, useRef } from "react";

export default function ZoomableImage({ src, alt = "", style = {}, maxHeight = "75dvh" }) {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const ref = useRef({ dist: 0, startScale: 1, startX: 0, startY: 0, lastTap: 0, dragging: false });
  return <img src={src} alt={alt} style={{ maxWidth: "100%", maxHeight, objectFit: "contain", ...style }} />;
}
