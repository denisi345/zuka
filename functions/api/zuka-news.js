export async function onRequest() {
  const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
  const nowIso = new Date().toISOString();
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
  const clean = (s) => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>?/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0*39;|&#8217;|&#x27;/g, "'").replace(/\s+/g, " ").trim();
  const rssSources = [
    ["BBC News Swahili", ["https:", "", "feeds.bbci.co.uk", "swahili", "rss.xml"].join("/")],
    ["VOA Swahili", ["https:", "", "voaswahili.com", "api", "z$q$pe_ti_"].join("/")],
    ["DW Kiswahili", ["https:", "", "dw.com", "xml", "rss-kis-all"].join("/")],
    ["BBC World News", ["https:", "", "feeds.bbci.co.uk", "news", "world", "rss.xml"].join("/")],
    ["BBC Sport", ["https:", "", "feeds.bbci.co.uk", "sport", "football", "rss.xml"].join("/")]
  ];
  const readMore = async (link, fb) => {
    let img = "", txt = fb || "";
    try {
      const pr = await fetch(link, { headers: { "User-Agent": ua } });
      if (!pr.ok) return { img, txt };
      const raw = await pr.text(); const main = (raw.match(/<article[\s\S]*?<\/article>/i)?.[0] || raw.match(/<main[\s\S]*?<\/main>/i)?.[0] || raw).replace(/<(nav|header|aside|footer|script|style)[\s\S]*?<\/\1>/gi, ""); const ht = main;
      img = (ht.match(/property=["']og:image["'][^>]+content=["'](https?:\/\/[^"']+)["']/i)?.at(1) || "").replace(/\/w=\d+\//, "/w=1080/");
      const ps = [...ht.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => clean(m[1])).filter((p) => p.length > 75 && !/Skip to content|BBC Homepage|Image source|Image caption|Getty Images|All rights reserved/i.test(p)).slice(0, 3);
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
const entries=[...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0,8);for(let i=0;i<entries.length;i++){const b=entries[i][1]||"";const t=clean(b.match(/<title>([\s\S]*?)<\/title>/)?.at(1));const d=clean(b.match(/<description>([\s\S]*?)<\/description>/)?.at(1));const lk=clean(b.match(/<link>([\s\S]*?)<\/link>/)?.at(1));let img=(b.match(/url=["'](https?:\/\/[^"']+)["']/i)?.at(1)||"").replace(/\/240\//,"/1024/");const ex=lk.startsWith("http")?await readMore(lk,d):{img:"",txt:d};if(!img&&ex.img)img=ex.img;if(t)out.push({id:"live-news-"+i+"-"+Date.now(),user_id:null,author_name:author,author_avatar:"",is_verified:true,content:ex.txt.length>35?t+"\n\n"+ex.txt:t,image_url:img,media_type:"image",created_at:nowIso});}
    } catch (_) {}
    return out;
  });
  const vidTask=(async()=>{const v=[];try{const r=await fetch(["https:","","archive.org","advancedsearch.php?q=subject:(funny+OR+comedy)+AND+mediatype:(movies)&fl[]=identifier,title,description&rows=6&page=1&output=json"].join("/"),{headers:{"User-Agent":ua}});const j=await r.json();for(const d of(j?.response?.docs||[])){const mr=await fetch(["https:","","archive.org","metadata",d.identifier].join("/"));const mj=await mr.json();const f=(mj?.files||[]).find(x=>x.name&&x.name.endsWith(".mp4")&&Number(x.size||0)<18000000);if(f)v.push({id:"funny-"+Date.now()+"-"+v.length,user_id:null,author_name:"ZUKA Funny",author_avatar:"",is_verified:true,content:clean(d.title)+"\n\n"+clean(Array.isArray(d.description)?d.description[0]:d.description).slice(0,250),image_url:["https:","","archive.org","download",d.identifier,encodeURIComponent(f.name)].join("/"),media_type:"video",created_at:nowIso});}}catch(_){}return v;})();
  return new Response(JSON.stringify({ ok: true, items: [...(await Promise.all(newsTasks)).flat(),...(await vidTask)] }), { status: 200, headers });
}
