export async function onRequest() {
  const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
  const nowIso = new Date().toISOString();
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
  const clean = (s) => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>?/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0*39;|&#8217;/g, "'").replace(/\s+/g, " ").trim();
  return new Response(JSON.stringify({ ok: true, items: [] }), { status: 200, headers });
}
