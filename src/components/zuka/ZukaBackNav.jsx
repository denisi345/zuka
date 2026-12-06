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
  return null;
}
