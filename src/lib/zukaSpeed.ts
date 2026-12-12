import { useEffect } from "react";

const MEM = new Map<string, any>();

export function getZukaCache<T>(key: string, fallback: T): T {
  if (MEM.has(key)) return MEM.get(key) as T;
  try {
    const raw = sessionStorage.getItem("zc_" + key);
    if (raw) {
      const val = JSON.parse(raw) as T;
      MEM.set(key, val);
      return val;
    }
  } catch {}
  return fallback;
}

export function setZukaCache<T>(key: string, val: T): void {
  MEM.set(key, val);
  try {
    sessionStorage.setItem("zc_" + key, JSON.stringify(val));
  } catch {}
}

export function ZukaSpeedEngine() {
  useEffect(() => {
    const run = () => {
      document.querySelectorAll("img").forEach((img, idx) => {
        if (!img.getAttribute("decoding")) img.setAttribute("decoding", "async");
        if (idx > 3 && !img.getAttribute("loading")) img.setAttribute("loading", "lazy");
      });
    };
    run();
    let t: any;
    const obs = new MutationObserver(() => { clearTimeout(t); t = setTimeout(run, 250); });
    obs.observe(document.body, { childList: true, subtree: true });
    return () => { clearTimeout(t); obs.disconnect(); };
  }, []);
  return null;
}
