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
  return null;
}
