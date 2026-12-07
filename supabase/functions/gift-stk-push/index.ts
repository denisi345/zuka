const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { tipId, reqId, payType, amount, currency, provider, phone, isCard } = await req.json();
    const cp=await(await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/system_settings?id=eq.1&select=payment_gateway",{headers:{apikey:Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"",Authorization:"Bearer "+(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"")}})).json().catch(()=>[]);if(cp?.[0]?.payment_gateway!=="flutterwave"){const refId=reqId?"zuka_req_"+reqId:"zuka_gift_"+(tipId||Date.now());const cpUrl=["https:","","checkout"+".clickpesa.com","payment-page?ref=PYP791558P"].join("/")+"&amount="+encodeURIComponent(String(amount||""))+"&currency="+encodeURIComponent(String(currency||"TZS"))+"&phone="+encodeURIComponent(String(phone||""))+"&orderReference="+encodeURIComponent(refId);return new Response(JSON.stringify({checkoutUrl:cpUrl}),{headers:{...cors,"Content-Type":"application/json"}});}const key = Deno.env.get("FLUTTERWAVE_SECRET_KEY") || Deno.env.get("FLW_SECRET_KEY");
    if (!amount || Number(amount) <= 0 || !phone) return new Response(JSON.stringify({ error: "Invalid amount or phone" }), { status: 400, headers: cors });
    if (!key) return new Response(JSON.stringify({ error: "Missing FLUTTERWAVE_SECRET_KEY" }), { status: 400, headers: cors });
    const tx_ref = reqId ? "zuka_req_" + reqId : "zuka_gift_" + (tipId || Date.now());
    const uPay = new Array("https:", "", "api.flutterwave.com", "v3", "payments").join("/");
    const uRed = new Array("https:", "", "zuka-world-app.pages.dev").join("/");
    if (isCard) {
      const res = await fetch(uPay, {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ tx_ref, amount, currency, redirect_url: uRed, customer: { email: phone }, customizations: { title: "ZUKA " + (payType || "Payment") } })
      });
      const json = await res.json();
      return new Response(JSON.stringify({ checkoutUrl: json?.data?.link || null, raw: json }), { headers: { ...cors, "Content-Type": "application/json" } });
    }
    const netMap: Record<string, string> = { "M-Pesa": "MPESA", "Mixx by Yas": "TIGO", "Airtel Money": "AIRTEL", "HaloPesa": "HALOPESA" };
    const uMob = new Array("https:", "", "api.flutterwave.com", "v3", "charges?type=mobile_money_tanzania").join("/");
    const res = await fetch(uMob, {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ tx_ref, amount, currency: currency || "TZS", email: "gift@zuka.app", phone_number: phone, network: netMap[provider] || "MPESA" })
    });
    const json = await res.json();
    return new Response(JSON.stringify({ status: json?.status, raw: json }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: cors });
  }
});
