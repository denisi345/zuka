export async function onRequest(context) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store"
  };
  const items = [];
  const nowIso = new Date().toISOString();
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

  
  const videoFeeds = [
    { url: "https://reddit.com/r/ContagiousLaughter/hot.json?limit=8", author: "Funny Videos" },
    { url: "https://://reddit.com/r/funny/hot.json?limit=8", author: "Comedy Clips" },
    { url: "https://://reddit.com/r/Damnthatsinteresting/hot.json?limit=8", author: "World News Video" }
  ];
  for (const vf of videoFeeds) {
    try {
      const r = await fetch(vf.url, { headers: { "User-Agent": "ZukaBot/1.0" } });
      if (!r.ok) continue;
      const j = await r.json();
      let added = 0;
      for (const ch of (j?.data?.children || [])) {
        if (added >= 2) break;
        const d = ch?.data;
        const rawVid = d?.secure_media?.reddit_video?.fallback_url || d?.media?.reddit_video?.fallback_url || "";
        if (!d || d.over_18 || !rawVid.includes(".mp4")) continue;
        items.push({ id: "funny-vid-" + d.id, user_id: null, author_name: vf.author, author_avatar: "", is_verified: false, content: String(d.title || "").trim(), image_url: rawVid.split("?")[0], media_type: "video", created_at: d.created_utc ? new Date(d.created_utc * 1000).toISOString() : nowIso });
        added++;
      }
    } catch (_) {}
  }
  
  const rssUrls = [
    ["BBC News Swahili", ["https:", "", "feeds.bbci.co.uk", "swahili", "rss.xml"].join("/")],
    ["Al Jazeera", ["https:", "", "aljazeera.com", "xml", "rss", "all.xml"].join("/")],
    ["Tanzania News", ["https:", "", "news.google.com", "rss?hl=sw&gl=TZ&ceid=TZ:sw"].join("/")],
    ["BBC Sport", ["https:", "", "feeds.bbci.co.uk", "sport", "football", "rss.xml"].join("/")]
  ];
  const clean = (s) => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>?/gm, " ").replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#0*39;|&#8217;/g, "'").replace(/&#8220;|&#8221;|&quot;/g, "\"").replace(/\s+/g, " ").trim();
  for (const [author, url] of rssUrls) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": ua } });
      if (!r.ok) continue;
      const xml = await r.text();
      for (const [i, m] of [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 3).entries()) {
        const b = m.at(1) || "";
        const t = clean(b.match(/<title>([\s\S]*?)<\/title>/)?.at(1));
        const d = clean(b.match(/<description>([\s\S]*?)<\/description>/)?.at(1));
        const link = clean(b.match(/<link>([\s\S]*?)<\/link>/)?.at(1));
        let img = (b.match(/url=["'](https?:\/\/[^"']+)["']/i)?.at(1) || "").replace(/\/240\//, "/1024/").replace(/w=\d+/, "w=1080");
        if (!img && link.startsWith("http")) {
          try { const pr = await fetch(link, { headers: { "User-Agent": ua } }); const ht = await pr.text(); img = (ht.match(/property=["']og:image["'][^>]+content=["'](https?:\/\/[^"']+)["']/i)?.at(1) || ht.match(/content=["'](https?:\/\/[^"']+)["'][^>]+property=["']og:image["']/i)?.at(1) || "").replace(/w=\d+/, "w=1080"); } catch (_) {}
        }
        if (t) items.push({ id: "live-news-" + author.replace(/\s+/g, "") + "-" + i + "-" + Date.now(), user_id: null, author_name: author, author_avatar: "", is_verified: false, content: d.length > 35 ? t + "\n\n" + d : t, image_url: img, media_type: "image", created_at: nowIso });
      }
    } catch (_) {}
  }

  return new Response(JSON.stringify({ ok: true, items }), { status: 200, headers });
}
