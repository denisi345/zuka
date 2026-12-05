import React, { useState, useRef } from "react";

export default function ZoomableImage({ src, alt = "", style = {}, maxHeight = "75dvh" }) {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const r = useRef({ d: 0, s: 1, x: 0, y: 0, tap: 0, drag: false });
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const onStart = (e) => {
    if (e.touches.length === 2) { r.current.d = dist(e.touches); r.current.s = scale; r.current.drag = false; }
    else if (e.touches.length === 1) {
      const now = Date.now(); if (now - r.current.tap < 280) { scale > 1 ? (setScale(1), setPos({ x: 0, y: 0 })) : setScale(2.5); } r.current.tap = now;
      if (scale > 1) { r.current.drag = true; r.current.x = e.touches[0].clientX - pos.x; r.current.y = e.touches[0].clientY - pos.y; }
    }
  };
  return <img src={src} alt={alt} style={{ maxWidth: "100%", maxHeight, objectFit: "contain", ...style }} />;
}
