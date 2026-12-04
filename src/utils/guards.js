export const safePercent = (raised, goal) => {
  const r = Number(raised) || 0;
  const g = Number(goal) || 0;
  return g <= 0 || r <= 0 ? 0 : Math.min(100, Math.round((r / g) * 100));
};

export const safeAmount = (v) => {
  const n = Number(v);
  return isNaN(n) || n < 0 ? 0 : n;
};

export const safeText = (t, fb = "") => (typeof t === "string" && t.trim() ? t.trim() : fb);

export const handleImageError = (e, fb = "/default-avatar.png") => {
  if (e?.target && e.target.src !== fb) {
    e.target.onerror = null;
    e.target.src = fb;
  }
};
