export async function onRequest() {
  const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
  const nowIso = new Date().toISOString();
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
  const clean = (s) => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>?/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0*39;|&#8217;/g, "'").replace(/&#8220;|&#8221;/g, '"').replace(/\s+/g, " ").trim();
  const rssSources = [
    ["BBC News Swahili", ["https:", "", "feeds.bbci.co.uk", "swahili", "rss.xml"].join("/")],
    ["VOA Swahili", ["https:", "", "voaswahili.com", "api", "z$q$pe_ti_"].join("/")],
    ["DW Kiswahili", ["https:", "", "dw.com", "xml", "rss-kis-all"].join("/")],
    ["Al Jazeera", ["https:", "", "aljazeera.com", "xml", "rss", "all.xml"].join("/")],
    ["BBC Sport", ["https:", "", "feeds.bbci.co.uk", "sport", "football", "rss.xml"].join("/")]
  ];
  return new Response(JSON.stringify({ ok: true, step: 1, items: [] }), { status: 200, headers });
}
