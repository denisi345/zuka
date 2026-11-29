import { supabase } from '@/integrations/supabase/client';

const RSS_SOURCES = [
  { name: 'BBC News Swahili', url: 'https://bbci.co.uk', fallbackImg: 'https://unsplash.com' },
  { name: 'Millard Ayo', url: 'https://millardayo.com', fallbackImg: 'https://unsplash.com' },
  { name: 'Al Jazeera English', url: 'https://aljazeera.com', fallbackImg: 'https://unsplash.com' }
];

const FUNNY_CURATED = [
  { id: 'funny-pic-1', author_name: 'Tanzania Comedy Hub', is_verified: false, content: 'Bosi akisema "leo tunatoka mapema saa kumi" halafu saa tisa na dakika hamsini anakuja na mafaili mapya matatu 😂🤦‍♂️', image_url: 'https://unsplash.com', media_type: 'image', time_label: 'Trending Comedy', likes_count: 14 },
  { id: 'funny-vid-2', author_name: 'Vichekesho Vya Bongo', is_verified: false, content: 'Pale unapoingia duka la simu kuulizia bei ya iPhone 16 Pro Max halafu muuzaji anakwambia "chukua tu kaka tutaelewana" wakati mfukoni una nauli ya daladala tu 😅📱', image_url: 'https://googleapis.com', media_type: 'video', time_label: 'Funny Video', likes_count: 23 }
];

export async function fetchLiveNewsAndFunny() { return []; }
