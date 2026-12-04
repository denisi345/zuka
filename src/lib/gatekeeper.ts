export const DEFAULT_GATES: Record<string, boolean> = {
  stories_enabled: true,
  stories_music: true,
  reels_enabled: true,
  marketplace_enabled: true,
  profile_view: true,
  ads_boost: true,
  foundations_enabled: true,
  messenger_enabled: true,
  gifts_enabled: true,
};

export function isGateOpen(gate: string): boolean {
  try {
    const raw = localStorage.getItem("zuka_gatekeeper");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed[gate] === "boolean") return parsed[gate];
    }
  } catch {}
  return DEFAULT_GATES[gate] ?? true;
}
