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
  const onMove = (e) => {
    if (e.touches.length === 2 && r.current.d > 0) { const n = Math.min(4, Math.max(1, r.current.s * (dist(e.touches) / r.current.d))); setScale(n); if (n === 1) setPos({ x: 0, y: 0 }); }
    else if (e.touches.length === 1 && r.current.drag && scale > 1) { setPos({ x: e.touches[0].clientX - r.current.x, y: e.touches[0].clientY - r.current.y }); }
  };
  const onEnd = () => { r.current.d = 0; r.current.drag = false; if (scale <= 1.05) { setScale(1); setPos({ x: 0, y: 0 }); } };
  return (<div onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", touchAction: "none" }}><img src={src} alt={alt} draggable={false} style={{ maxWidth: "100%", maxHeight, objectFit: "contain", transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${scale})`, transition: r.current.drag || r.current.d > 0 ? "none" : "transform 0.18s ease-out", ...style }} /></div>);
}
