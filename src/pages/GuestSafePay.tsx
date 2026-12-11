import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export default function GuestSafePay() {
  const sp = new URLSearchParams(window.location.search);
  const orderId = sp.get("order") || "";
  const token = sp.get("token") || "";
  const sellerId = sp.get("seller") || sp.get("safepay_seller") || "";
  const [order, setOrder] = useState<any>(null);
  const [seller, setSeller] = useState<any>(null);
  const [item, setItem] = useState(sp.get("item") || "");
  const [amount, setAmount] = useState(sp.get("amount") || "");
  const [cur, setCur] = useState(sp.get("cur") === "USD" ? "USD" : "TZS");
  const [hours, setHours] = useState("24");
  const [pinCode, setPinCode] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [phone, setPhone] = useState("");
  const [prov, setProv] = useState("mpesa");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (orderId && token) {
      supabase.from("marketplace_orders").select("*").eq("id", orderId).eq("guest_token", token).maybeSingle().then(({ data }) => { if (!data) return; if (data.escrow_status === "held" && data.delivery_status !== "disputed" && data.auto_release_at && new Date(data.auto_release_at).getTime() <= Date.now()) { supabase.from("marketplace_orders").update({ delivery_status: "delivered", escrow_status: "released", updated_at: new Date().toISOString() }).eq("id", data.id).eq("guest_token", token); setOrder({ ...data, delivery_status: "delivered", escrow_status: "released" }); setMsg("⏰ +1h grace period ended. Payment auto-released to seller!"); } else { setOrder(data); } });
      return;
    }
    if (!sellerId) return;
    supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified").eq("id", sellerId).maybeSingle().then(({ data }) => {
      if (data) setSeller(data);
    });
  }, [sellerId]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    if (!sellerId || !item.trim() || !buyerName.trim() || !Number.isFinite(n) || n <= 0 || busy) return;
    setBusy(true);
    setMsg("");
    try {
      const isCard = prov === "card";
      const gToken = Math.random().toString(36).slice(2) + Date.now().toString(36);
      const dPin = String(Math.floor(1000 + Math.random() * 9000));
      const autoRel = new Date(Date.now() + (Number(hours || 24) + 1) * 3600000).toISOString();
      const { data: reqRow } = await supabase.from("payment_requests").insert({
        user_id: sellerId,
        request_type: "safepay_guest",
        amount: n,
        currency: cur,
        payment_provider: prov,
        payment_account: isCard ? "card" : phone.trim(),
        status: "pending",
      }).select("id").single();

      const { data: fw, error: fwErr } = await supabase.functions.invoke("gift-stk-push", {
        body: { reqId: reqRow?.id, payType: `Safe-Pay (${buyerName.trim()}): ${item.trim()}`, amount: n, currency: cur, provider: prov, phone: phone.trim(), isCard },
      });
      if (fwErr) {
        setMsg("⚠️ " + (fwErr.message || "Payment request failed"));
        setBusy(false);
        return;
      }
      const { data: ord } = await supabase.from("marketplace_orders").insert({ seller_id: sellerId, item_title: item.trim() + " (" + buyerName.trim() + " • " + hours + "h)", amount: n, currency: cur, escrow_status: "held", delivery_status: "processing", guest_token: gToken, delivery_pin: dPin, buyer_phone: phone.trim(), auto_release_at: autoRel }).select("id").single();
      const link = window.location.origin + "/pay?order=" + (ord?.id || reqRow?.id) + "&token=" + gToken;
      setPinCode(dPin); setReceiptUrl(link);
      await supabase.from("notifications").insert({
        user_id: sellerId,
        type: "safepay",
        message: `🛡️ New Safe-Pay Order from ${buyerName.trim()} (${phone.trim() || "Card"}): ${item.trim()} — ${cur} ${n.toLocaleString()}`,
      }).then(() => {}, () => {});

      setDone(true);
      setMsg(fw?.checkoutUrl ? "Redirecting to card payment..." : "✅ STK Push sent! Enter your PIN on your phone to lock funds.");
      if (fw?.checkoutUrl) window.location.href = fw.checkoutUrl;
    } catch (err: any) {
      setMsg("⚠️ " + (err?.message || "Network error, try again"));
    } finally {
      setBusy(false);
    }
  };

  const confirmOrder = async () => { if (!order || order.escrow_status !== "held" || busy) return; setBusy(true); await supabase.from("marketplace_orders").update({ delivery_status: "delivered", escrow_status: "released", updated_at: new Date().toISOString() }).eq("id", order.id).eq("guest_token", token); setOrder({ ...order, delivery_status: "delivered", escrow_status: "released" }); setMsg("✅ Confirmed! Funds released to seller."); setBusy(false); };
  const disputeOrder = async () => { if (!order || order.escrow_status !== "held" || busy) return; setBusy(true); await supabase.from("marketplace_orders").update({ delivery_status: "disputed", updated_at: new Date().toISOString() }).eq("id", order.id).eq("guest_token", token); setOrder({ ...order, delivery_status: "disputed" }); setMsg("⚠️ Dispute opened! Funds frozen for ZUKA CEO review."); setBusy(false); };
  if (orderId && token) return (<div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4"><div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-400/40 p-5 space-y-3"><div className="font-black text-amber-300">🛡️ ZUKA Safe-Pay Order</div>{order ? (<><div className="text-sm font-bold">{order.item_title}</div><div className="text-lg font-black text-amber-300">{order.currency} {Number(order.amount).toLocaleString()}</div><div className="text-xs text-slate-400">Status: <strong className="uppercase text-white">{order.delivery_status}</strong> • PIN: <strong className="text-emerald-300">{order.delivery_pin}</strong></div>{msg && <div className="text-xs font-bold text-emerald-300">{msg}</div>}{order.escrow_status === "held" && order.delivery_status !== "disputed" && (<div className="space-y-2 pt-2"><button type="button" disabled={busy} onClick={confirmOrder} className="w-full py-3 rounded-xl bg-emerald-600 font-black text-sm">✅ Confirm Delivered (Release Payment)</button><button type="button" disabled={busy} onClick={disputeOrder} className="w-full py-2.5 rounded-xl bg-rose-600/20 border border-rose-500/40 text-rose-300 font-bold text-xs">⚠️ Not Received / Open Dispute</button></div>)}</>) : (<div className="text-xs text-slate-400">Loading receipt...</div>)}<a href="/signup" className="block text-center w-full py-2.5 rounded-xl bg-white/10 text-xs font-bold">📲 Open ZUKA App</a></div></div>);
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-400/40 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🛡️</span>
            <div>
              <div className="font-black text-amber-300 text-base">ZUKA Safe-Pay</div>
              <div className="text-[11px] text-slate-400">100% Escrow Buyer Protection</div>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">VERIFIED ESCROW</span>
        </div>

        <div className="bg-amber-400/10 border border-amber-400/30 rounded-xl p-3 text-[11px] text-amber-100 space-y-1"><div className="font-extrabold text-amber-300">🛡️ Buyer Protection Rules</div><div>1. Your payment is securely held by ZUKA until you receive your item.</div><div>2. After receiving your item: use your <strong>Confirm Link</strong> if you have internet, or send your <strong>4-Digit PIN</strong> directly to the seller if offline.</div><div>3. If you do not receive your item on time, click <strong>Not Received</strong> before the +1h grace ends.</div><div>4. If agreed time + 1h grace passes with no dispute, payment auto-releases to the seller.</div></div>
        {seller && (
          <div className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/10">
            <img src={seller.avatar_url || "/zuka-192.png"} alt="" className="w-11 h-11 rounded-full object-cover border border-amber-400" />
            <div>
              <div className="text-xs text-slate-400">Paying Seller</div>
              <div className="font-bold text-sm flex items-center gap-1">
                {seller.full_name || seller.username}
                {seller.is_verified && <span className="text-blue-400 text-xs">✔</span>}
              </div>
            </div>
          </div>
        )}

        {!done ? (
          <form onSubmit={handlePay} className="space-y-3">
            <div>
              <label className="text-xs text-slate-300 font-semibold">Item / Service</label>
              <input required value={item} onChange={(e) => setItem(e.target.value)} placeholder="e.g. Sneakers, iPhone, Graphic Design" className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-800 border border-white/10 text-sm text-white" />
            </div>
            <div className="flex gap-2">
              <div className="w-24">
                <label className="text-xs text-slate-300 font-semibold">Currency</label>
                <select value={cur} onChange={(e) => setCur(e.target.value)} className="w-full mt-1 px-2 py-2 rounded-xl bg-slate-800 border border-white/10 text-sm font-bold text-white">
                  <option value="TZS">TZS</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="text-xs text-slate-300 font-semibold">Amount</label>
                <input required type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-800 border border-white/10 text-sm font-bold text-white" />
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-300 font-semibold">Your Full Name</label>
              <input required value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Enter your name" className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-800 border border-white/10 text-sm text-white" />
            </div>
            <div className="flex gap-2">
              <select value={prov} onChange={(e) => setProv(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-800 border border-white/10 text-xs font-bold text-amber-300">
                <option value="mpesa">M-Pesa</option>
                <option value="mixx">Mixx by Yas</option>
                <option value="airtel">Airtel Money</option>
                <option value="halopesa">HaloPesa</option>
                <option value="mtn">MTN MoMo</option>
                <option value="card">Global Card</option>
              </select>
              {prov !== "card" && (
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (07... / 255...)" className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-white/10 text-sm text-white" />
              )}
            </div>
            {msg && <div className="text-xs font-bold text-amber-300">{msg}</div>}
            <button type="submit" disabled={busy || !sellerId} className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-sm shadow-lg">
              {busy ? "Processing..." : `🛡️ Pay Safely (${cur} ${Number(amount || 0).toLocaleString()})`}
            </button>
          </form>
        ) : (
          <div className="space-y-3 text-center py-2">
            <div className="text-3xl">🎉🛡️</div>
            <div className="font-black text-base text-emerald-400">Safe-Pay Escrow Initiated!</div>
            <div className="text-xs text-slate-300">{msg}</div>
            <a href={"sms:" + phone + "?body=" + encodeURIComponent("ZUKA Safe-Pay (PIN: " + pinCode + "): Confirm delivery or report issue within " + hours + "h: " + receiptUrl)} className="block w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">📩 Save Link & PIN to SMS</a>
            <a href={receiptUrl} className="block w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs">📋 Open Confirm / Dispute Page</a>
            <a href="/signup" className="block w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm">
              📲 Install ZUKA App & Track Order
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
