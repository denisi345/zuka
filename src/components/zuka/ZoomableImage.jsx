import React, { useState, useRef } from "react";

export default function ZoomableImage({ src, alt = "", style = {}, maxHeight = "75dvh" }) {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const r = useRef({ d: 0, s: 1, x: 0, y: 0, tap: 0, drag: false });
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  return <img src={src} alt={alt} style={{ maxWidth: "100%", maxHeight, objectFit: "contain", ...style }} />;
}
