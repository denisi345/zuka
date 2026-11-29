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
  return resList;
}
