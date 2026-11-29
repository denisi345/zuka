import { supabase } from '@/integrations/supabase/client';
const H = 'https://';
const IMG1 = H + '://unsplash.com';
const IMG2 = H + '://unsplash.com';
const VID1 = H + '://googleapis.com';
const RSS_SOURCES = [
  { name: 'BBC News Swahili', url: H + 'feeds.bbci.co.uk/swahili/rss.xml', fallbackImg: IMG1 },
  { name: 'Millard Ayo', url: H + '://millardayo.com', fallbackImg: IMG2 },
  { name: 'Al Jazeera English', url: H + '://aljazeera.com', fallbackImg: IMG1 },
  { name: 'CNN Top Stories', url: H + '://cnn.com', fallbackImg: IMG2 },
  { name: 'BBC Sport Football', url: H + 'feeds.bbci.co.uk/sport/football/rss.xml', fallbackImg: IMG1 },
  { name: 'TechCrunch News', url: H + '://techcrunch.com', fallbackImg: IMG2 }
];
export async function fetchLiveNewsAndFunny() { return []; }
