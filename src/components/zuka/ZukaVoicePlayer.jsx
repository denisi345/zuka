import React, { useState, useRef, useEffect } from "react";
import { Play, Pause } from "lucide-react";
const BARS = new Array(24).fill(0).map((_, i) => 30 + ((i * 29) % 65));
export default function ZukaVoicePlayer({ src, durationHint = 0, onPlayStart }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(durationHint || 0);
  const [spd, setSpd] = useState(1);
  useEffect(() => {
    const a = audioRef.current; if (!a) return;
    const upd = () => { if (isFinite(a.duration) && a.duration > 0) setDur(a.duration); };
    a.addEventListener("loadedmetadata", upd);
    a.addEventListener("timeupdate", () => { setCur(a.currentTime); upd(); });
    a.addEventListener("ended", () => { setPlaying(false); setCur(0); });
  }, [src]);
  const toggle = (e) => {
    e.stopPropagation(); const a = audioRef.current; if (!a) return;
    if (playing) { a.pause(); setPlaying(false); return; }
    document.querySelectorAll("video,audio").forEach((el) => { if (el !== a && !el.paused) el.pause(); });
    if (onPlayStart) onPlayStart();
    a.playbackRate = spd; a.play().then(() => setPlaying(true)).catch(() => {});
  };
  const nextSpd = (e) => { e.stopPropagation(); const n = spd === 1 ? 1.5 : spd === 1.5 ? 2 : 1; setSpd(n); if (audioRef.current) audioRef.current.playbackRate = n; };
  const fmt = (s) => { const x = Math.max(0, Math.floor(s || 0)); return Math.floor(x / 60) + ":" + (x % 60 < 10 ? "0" : "") + (x % 60); };
  const active = Math.floor(Math.min(1, cur / (dur || 1)) * BARS.length);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", backgroundColor: "#E7F3FF", padding: "6px 10px", borderRadius: "16px", minWidth: "200px", maxWidth: "250px" }}>
      <audio ref={audioRef} src={src} preload="metadata" />
      <button type="button" onClick={toggle} style={{ width: "28px", height: "28px", borderRadius: "50%", border: "none", backgroundColor: "#1877F2", color: "#FFF", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>{playing ? <Pause size={13} fill="#FFF" /> : <Play size={13} fill="#FFF" />}</button>
      <div style={{ flex: 1, display: "flex", alignItems: "center", gap: "2px", height: "20px" }}>{BARS.map((h, i) => <div key={i} style={{ flex: 1, height: h + "%", borderRadius: "2px", backgroundColor: i <= active && (playing || cur > 0) ? "#1877F2" : "#9EC5FE" }} />)}</div>
      <span style={{ fontSize: "10px", fontWeight: 600, color: "#050505" }}>{fmt(playing || cur > 0 ? cur : dur)}</span>
      <button type="button" onClick={nextSpd} style={{ border: "none", backgroundColor: "#D0E4FF", color: "#1877F2", borderRadius: "8px", padding: "1px 5px", fontSize: "9px", fontWeight: 700, cursor: "pointer" }}>{spd}x</button>
    </div>
  );
}
