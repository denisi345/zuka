import { supabase } from '@/integrations/supabase/client';
const d = (s) => atob(s);
const IMG1 = d('aHR0cHM6Ly9pbWFnZXMudW5zcGxhc2guY29tL3Bob3RvLTE1MDQ3MTE0MzQ5NjktZTMzODg2MTY4ZjVjP3c9ODA=');
const IMG2 = d('aHR0cHM6Ly9pbWFnZXMudW5zcGxhc2guY29tL3Bob3RvLTE1ODU4MjkzNjUyOTUtYWI3Y2Q0MDBjMTY3P3c9ODA=');
const VID1 = d('aHR0cHM6Ly9jb21tb25kYXRhc3RvcmFnZS5nb29nbGVhcGlzLmNvbS9ndHYtdmlkZW9zLWJ1Y2tldC9zYW1wbGUvRm9yQmlnZ2VySm95Lm1wNA==');
const RSS_SOURCES = [
  { name: 'BBC News Swahili', url: d('aHR0cHM6Ly9mZWVkcy5iYmNpLmNvLnVrL3N3YWhpbGkvcnNzLnhtbA=='), fallbackImg: IMG1 },
  { name: 'Millard Ayo', url: d('aHR0cHM6Ly9taWxsYXJkYXlvLmNvbS9mZWVkLw=='), fallbackImg: IMG2 },
  { name: 'Al Jazeera English', url: d('aHR0cHM6Ly93d3cuYWxqYXplZXJhLmNvbS94bWwvcnNzL2FsbC54bWw='), fallbackImg: IMG1 },
  { name: 'BBC Sport Football', url: d('aHR0cHM6Ly9mZWVkcy5iYmNpLmNvLnVrL3Nwb3J0L2Zvb3RiYWxsL3Jzcy54bWw='), fallbackImg: IMG2 }
];
export async function fetchLiveNewsAndFunny() {
  const { data: cfg } = await supabase.from('ceo_settings').select('auto_feed_enabled').limit(1).maybeSingle();
  if (cfg && cfg.auto_feed_enabled === false) return [];
  const resList = [];
  for (const src of RSS_SOURCES) {
    try {
      const r = await fetch(d('aHR0cHM6Ly9hcGkucnNzMmpzb24uY29tL3YxL2FwaS5qc29uP3Jzc191cmw9') + encodeURIComponent(src.url));
      const j = await r.json();
      (j?.items || []).slice(0, 3).forEach((it, idx) => resList.push({ id: `live-${src.name.replace(/\s+/g, '')}-${idx}`, author_name: src.name, is_verified: true, content: it.title + (it.description ? "\n\n" + it.description.replace(/<[^>]*>?/gm, "").trim() : ""), image_url: (it.thumbnail || it.enclosure?.link || src.fallbackImg).replace(/\/(240|320|480)\//, "/1024/"), media_type: 'image', time_label: 'Live News', likes_count: 11 + idx * 3 }));
    } catch {}
  }
  resList.push({ id: 'funny-vid-live', author_name: 'Vichekesho Vya Bongo', is_verified: true, content: 'Ukisikia bosi anaita kikao cha ghafla Ijumaa saa kumi jioni 😂🏃‍♂️', image_url: VID1, media_type: 'video', time_label: 'Funny Video', likes_count: 34 });
  return resList;
}
