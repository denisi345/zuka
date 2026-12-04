import { supabase } from "../integrations/supabase/client";

const DEFAULTS: Record<string, boolean> = {
  auto_feed_enabled: true,
  foundations_enabled: true,
  marketplace_enabled: true,
  gifts_enabled: true,
  reels_enabled: true,
  stories_enabled: true,
  invites_enabled: true,
  messenger_enabled: true,
  ads_boost: true,
  maintenance_mode: false,
};

let cache: Record<string, boolean> = { ...DEFAULTS };
try {
  const saved = JSON.parse(localStorage.getItem("zuka_gatekeeper") || "{}");
  cache = { ...cache, ...saved };
} catch {}

supabase.from("ceo_settings").select("*").limit(1).maybeSingle().then(({ data }) => {
  if (data) {
    Object.keys(DEFAULTS).forEach((k) => {
      if (typeof data[k] === "boolean") cache[k] = data[k];
    });
    try { localStorage.setItem("zuka_gatekeeper", JSON.stringify(cache)); } catch {}
  }
}).catch(() => {});

export const isGateOpen = (key: string): boolean => cache[key] ?? true;
