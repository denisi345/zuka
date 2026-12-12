Deno.serve(async (req) => {
  try {
    const whSecret = Deno.env.get("FLW_WEBHOOK_HASH") || Deno.env.get("FLUTTERWAVE_WEBHOOK_HASH");
    if (whSecret && req.headers.get("verif-hash") !== whSecret) return new Response("Unauthorized", { status: 401 });
    const body = await req.json();
    const txRef = body?.data?.tx_ref || "";
    const ev=String(body?.event||body?.data?.status||body?.status||"").toLowerCase();const ok=ev==="successful"||ev==="success"||ev==="payment received"||ev==="payment.received";
    const u = Deno.env.get("SUPABASE_URL")!;
    const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const h = { apikey: k, Authorization: "Bearer " + k, "Content-Type": "application/json" };
    if (txRef.startsWith("zuka_gift_")) {
      const id = encodeURIComponent(txRef.replace("zuka_gift_", ""));
      const tipArr = await (await fetch(`${u}/rest/v1/creator_tips?id=eq.${id}&select=id,amount,post_id,payment_status`, { headers: h })).json();
      const setArr = await (await fetch(`${u}/rest/v1/system_settings?id=eq.1&select=gift_commission_percent,foundation_commission_percent`, { headers: h })).json();
      const gross = Number(tipArr?.[0]?.amount || body?.data?.amount || 0);
      const isFnd = String(tipArr?.[0]?.post_id || "").startsWith("foundation:");
      const pct = Number(isFnd ? (setArr?.[0]?.foundation_commission_percent ?? 0) : (setArr?.[0]?.gift_commission_percent ?? 0));
      const net = Math.max(0, Number((gross * (1 - pct / 100)).toFixed(2)));
      await fetch(`${u}/rest/v1/creator_tips?id=eq.${id}`, { method: "PATCH", headers: h, body: JSON.stringify({ payment_status: ok ? "paid" : "failed", creator_net: ok ? net : 0, transaction_ref: String(body?.data?.id || "") }) });
      if (ok && isFnd && tipArr?.[0]?.payment_status !== "paid") { const fId = encodeURIComponent(String(tipArr?.at(0)?.post_id || "").replace("foundation:", "")); const fArr = await (await fetch(`${u}/rest/v1/zuka_foundations?id=eq.${fId}&select=raised_amount`, { headers: h })).json(); if (Array.isArray(fArr) && fArr.at(0)) await fetch(`${u}/rest/v1/zuka_foundations?id=eq.${fId}`, { method: 'PATCH', headers: h, body: JSON.stringify({ raised_amount: Number(((Number(fArr.at(0).raised_amount || 0)) + net).toFixed(2)) }) }); }
          } else if (txRef.startsWith("zuka_req_") && ok) {
      const id = encodeURIComponent(txRef.replace("zuka_req_", ""));
      const rArr = await (await fetch(`${u}/rest/v1/payment_requests?id=eq.${id}&select=*`, { headers: h })).json();
      const r = Array.isArray(rArr) ? (rArr[0] || {}) : {};
      await fetch(`${u}/rest/v1/payment_requests?id=eq.${id}`, { method: "PATCH", headers: h, body: JSON.stringify({ status: "approved" }) });
      if (r.request_type === "blue_tick" && r.user_id) {
        const pArr = await (await fetch(`${u}/rest/v1/profiles?id=eq.${r.user_id}&select=verified_until`, { headers: h })).json();
        const curExp = pArr?.[0]?.verified_until ? new Date(pArr[0].verified_until).getTime() : 0;
        const base = curExp > Date.now() ? curExp : Date.now();
        const days = Number(r.duration_days || 30);
        await fetch(`${u}/rest/v1/profiles?id=eq.${r.user_id}`, { method: "PATCH", headers: h, body: JSON.stringify({ is_verified: true, is_blue_tick: true, verified_until: new Date(base + days * 86400000).toISOString() }) });
      } else if (r.request_type === "boost" && r.target_id) {
        const exp = new Date(Date.now() + Number(r.duration_days || 3) * 86400000).toISOString();
        const tbl = r.target_type === "marketplace" ? "marketplace_listings" : "posts";
        await fetch(`${u}/rest/v1/${tbl}?id=eq.${encodeURIComponent(r.target_id)}`, { method: "PATCH", headers: h, body: JSON.stringify({ is_boosted: true, boost_expires_at: exp }) });
      }
    }
    return new Response("ok", { status: 200 });
  } catch (e) { return new Response(String(e), { status: 500 }); }
});
