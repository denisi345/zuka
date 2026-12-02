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
  return null;
}
