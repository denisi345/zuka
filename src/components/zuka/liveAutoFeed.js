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
      if (Array.isArray(j?.items) && j.items.length > 0) return j.items;
    }
  } catch (_) {}

  return [];
}
