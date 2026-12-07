export async function onRequest(context) {
  const u = new URL(context.request.url);
  const title = (u.searchParams.get("title") || "Watch on ZUKA").slice(0, 120);
  const img = u.searchParams.get("img") || (u.origin + "/favicon.ico");
  const go = u.searchParams.get("go") || u.origin;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)} | ZUKA</title><meta property="og:site_name" content="ZUKA"><meta property="og:type" content="video.other"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="Watch this video on ZUKA"><meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image"><meta http-equiv="refresh" content="0;url=${esc(go)}"></head><body><script>location.replace(${JSON.stringify(go)});</script></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
