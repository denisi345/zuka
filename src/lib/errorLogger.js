import { supabase } from "../integrations/supabase/client";
const sent = new Set();
export async function reportZukaError(msg, comp = "Runtime", stack = "") {
  try {
    const clean = String(msg || "Error").slice(0, 400);
    if (sent.has(clean)) return;
    sent.add(clean);
    await supabase.from("system_error_logs").insert([{ source: "zuka-web", component: comp, error_message: clean, stack_trace: String(stack || "").slice(0, 1500), page_url: window.location.href }]);
  } catch (_) {}
}
export function initZukaErrorMonitor() {
  if (typeof window === "undefined" || window.__ZUKA_MON__) return;
  window.__ZUKA_MON__ = true;
  window.addEventListener("error", (e) => reportZukaError(e.message, "Window", e.error?.stack));
  window.addEventListener("unhandledrejection", (e) => reportZukaError(e.reason?.message || e.reason, "Promise", e.reason?.stack));
}
