export async function onRequest() {
  const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
  const nowIso = new Date().toISOString();
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
  const clean = (s) => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>?/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0*39;|&#8217;/g, "'").replace(/\s+/g, " ").trim();
  const rssSources = [
    ["BBC News Swahili", ["https:", "", "feeds.bbci.co.uk", "swahili", "rss.xml"].join("/")],
    ["VOA Swahili", ["https:", "", "voaswahili.com", "api", "z$q$pe_ti_"].join("/")],
    ["DW Kiswahili", ["https:", "", "dw.com", "xml", "rss-kis-all"].join("/")],
    ["Al Jazeera", ["https:", "", "aljazeera.com", "xml", "rss", "all.xml"].join("/")],
    ["BBC Sport", ["https:", "", "feeds.bbci.co.uk", "sport", "football", "rss.xml"].join("/")]
  ];
  const readMore = async (link, fb) => {
    let img = "", txt = fb || "";
    try {
      const pr = await fetch(link, { headers: { "User-Agent": ua } });
      if (!pr.ok) return { img, txt };
      const ht = await pr.text();
      img = (ht.match(/property=["']og:image["'][^>]+content=["'](https?:\/\/[^"']+)["']/i)?.at(1) || "").replace(/\/w=\d+\//, "/w=1080/");
      const ps = [...ht.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => clean(m[1])).filter((p) => p.length > 65).slice(0, 3);
      if (ps.length >= 2) txt = ps.join("\n\n");
    } catch (_) {}
    return { img, txt };
  };
  const newsTasks = rssSources.map(async ([author, url]) => {
    const out = [];
    try {
      const r = await fetch(url, { headers: { "User-Agent": ua } });
      if (!r.ok) return out;
      const xml = await r.text();
      const entries = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 8);
      for (let i = 0; i < entries.length; i++) {
        const b = entries[i][1] || "";
        const t = clean(b.match(/<title>([\s\S]*?)<\/title>/)?.at(1));
        const d = clean(b.match(/<description>([\s\S]*?)<\/description>/)?.at(1));
        const link = clean(b.match(/<link>([\s\S]*?)<\/link>/)?.at(1));
        let img = (b.match(/url=["'](https?:\/\/[^"']+)["']/i)?.at(1) || "").replace(/\/240\//, "/1024/");
        const ex = link.startsWith("http") ? await readMore(link, d) : { img: "", txt: d };
        if (!img && ex.img) img = ex.img;
        if (t) out.push({ id: "live-news-" + author.replace(/\s+/g, "") + "-" + i + "-" + Date.now(), user_id: null, author_name: author, author_avatar: "", is_verified: true, content: ex.txt.length > 35 ? t + "\n\n" + ex.txt : t, image_url: img, media_type: "image", created_at: nowIso });
      }
    } catch (_) {}
    return out;
  });
  const items = (await Promise.all(newsTasks)).flat();
  return new Response(JSON.stringify({ ok: true, items }), { status: 200, headers });
}
