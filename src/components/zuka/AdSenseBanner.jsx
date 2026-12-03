import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
const AdSenseBanner = () => {
  const [ad, setAd] = useState(null);
  useEffect(() => {
    supabase.from("system_settings").select("adsense_enabled, adsense_client_id, adsense_slot_id").limit(1).maybeSingle()
      .then(({ data }) => {
        if (!data?.adsense_enabled || !data?.adsense_client_id?.startsWith("ca-pub-")) return;
        const c = data.adsense_client_id.trim();
        setAd({ c, s: (data.adsense_slot_id || "").trim() });
        if (!document.querySelector('script[data-zuka-ads="1"]')) {
          const sc = document.createElement("script"); sc.async = true; sc.crossOrigin = "anonymous";
          sc.src = `https://googlesyndication.com{c}`;
          sc.setAttribute("data-zuka-ads", "1"); document.head.appendChild(sc);
        }
      });
  }, []);
  useEffect(() => { if (ad?.s) try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (_) {} }, [ad]);
  if (!ad?.s) return null;
  return (<div style={{ background: "#fff", borderRadius: 10, padding: 12, margin: "10px 0", border: "1px solid #E4E6EB" }}><div style={{ fontSize: 11, fontWeight: 600, color: "#65676B", marginBottom: 6 }}>SPONSORED</div><ins className="adsbygoogle" style={{ display: "block" }} data-ad-client={ad.c} data-ad-slot={ad.s} data-ad-format="auto" data-full-width-responsive="true" /></div>);
};
export default AdSenseBanner;
