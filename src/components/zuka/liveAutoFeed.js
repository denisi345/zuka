import { supabase } from '@/integrations/supabase/client';

export async function fetchLiveNewsAndFunny() {
  try {
    const { data: cfg } = await supabase.from('ceo_settings').select('auto_feed_enabled').limit(1).maybeSingle();
    if (cfg && cfg.auto_feed_enabled === false) return [];
  } catch (_) {}

  try {
    const r = await fetch('/api/zuka-news?t=' + Date.now(), { cache: 'no-store' });
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j?.items) && j.items.length > 0) { const k = j.items.slice(0,3).map(x=>x.id).join(","); if (localStorage.getItem("zuka_ai_last") !== k) { localStorage.setItem("zuka_ai_last", k); window.dispatchEvent(new CustomEvent("zuka:ai-badge", { detail: j.items.length })); } supabase.from("app_settings").upsert({ setting_key: "zuka_ceo_health_report", setting_value: { ai_items: j.items.length, updated_at: new Date().toISOString() } }).then(() => {}); return j.items; }
    }
  } catch (_) {}

  return [];
}
