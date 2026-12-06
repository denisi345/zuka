import React, { useEffect, useRef } from "react";
const T = { friends: "Friends", messenger: "Messages", notifications: "Notifications", marketplace: "Marketplace", saved: "Saved", events: "Events" };
export default function ZukaBackNav({ activeTab = "feed", menuOpen = false, initialReel = null, onBack, showBar = true }) {
  const isSub = Boolean(menuOpen || initialReel || (activeTab && activeTab !== "feed"));
  const depth = useRef(0), popping = useRef(false), prevKey = useRef("feed|0|0");
  useEffect(() => {
    const key = `${activeTab}|${menuOpen ? 1 : 0}|${initialReel ? 1 : 0}`;
    if (popping.current) { popping.current = false; prevKey.current = key; return; }
    if (isSub && key !== prevKey.current) { window.history.pushState({ zukaNav: true, key }, ""); depth.current += 1; }
    else if (!isSub) { depth.current = 0; }
    prevKey.current = key;
  }, [activeTab, menuOpen, initialReel, isSub]);
  useEffect(() => {
    const onPop = () => { if (isSub && onBack) { popping.current = true; if (depth.current > 0) depth.current -= 1; onBack(); } };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [isSub, onBack]);
  const handleUiBack = () => { if (depth.current > 0) window.history.back(); else if (onBack) onBack(); };
  if (!showBar || !isSub || menuOpen || initialReel || activeTab === "reels" || activeTab === "profile") return null;
  return (
    <div style={{ position: "sticky", top: 0, zIndex: 1100, height: 48, background: "#fff", borderBottom: "1px solid #E4E6EB", display: "flex", alignItems: "center", gap: 8, padding: "0 8px" }}>
      <button type="button" onClick={handleUiBack} style={{ width: 36, height: 36, borderRadius: "50%", border: "none", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="#050505"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
      </button>
      <span style={{ fontSize: 17, fontWeight: 700, color: "#050505" }}>{T[activeTab] || "Back"}</span>
    </div>
  );
}
