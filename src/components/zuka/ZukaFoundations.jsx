import React, { useEffect, useState } from "react";
import { Heart, Share2, Plus, X, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import CreatorGiftModal from "./CreatorGiftModal";

export default function ZukaFoundations({ profile, onClose, initialId }) {
  const [items, setItems] = useState([]);
  const [payItem, setPayItem] = useState(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", desc: "", goal: "" });
  const load = async () => { const { data } = await supabase.from("zuka_foundations").select("*").order("created_at", { ascending: false }); setItems(data || []); };
  useEffect(() => { load(); }, []);
  const create = async (e) => { e.preventDefault(); if (!f.title || !f.goal || !profile?.id) return; await supabase.from("zuka_foundations").insert({ user_id: profile.id, title: f.title, description: f.desc, goal_amount: Number(f.goal), whatsapp_phone: profile.phone || "" }); setF({ title: "", desc: "", goal: "" }); setOpen(false); load(); };
  const shareWa = (it) => { const url = `${window.location.origin}/?foundation=${it.id}`; window.open(`https://wa.me{encodeURIComponent(it.title + "\n" + (it.description || "") + "\nSupport & donate here: " + url)}`, "_blank"); };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 13000, background: "#F0F2F5", overflowY: "auto", padding: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", background: "#fff", padding: 12, borderRadius: 12, marginBottom: 12 }}>
        <button onClick={onClose}>← Back</button><b>ZUKA Foundations</b>
        <button onClick={() => setOpen(!open)} style={{ background: "#1877F2", color: "#fff", border: 0, borderRadius: 8, padding: "6px 12px" }}>+ Create</button>
      </div>
  );
      {open && <form onSubmit={create} style={{ background: "#fff", padding: 12, borderRadius: 12, marginBottom: 12, display: "grid", gap: 8 }}>
        <input placeholder="Campaign Title" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} required />
        <textarea placeholder="Story & instructions..." value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} />
        <input type="number" placeholder="Goal Amount" value={f.goal} onChange={e => setF({ ...f, goal: e.target.value })} required />
        <button type="submit" style={{ background: "#42B72A", color: "#fff", border: 0, padding: 10, borderRadius: 8 }}>Publish Foundation</button>
      </form>}
      {[...items].sort((a, b) => (b.id === initialId) - (a.id === initialId)).map(it => { const pct = Math.min(100, Math.round(((it.raised_amount || 0) / (it.goal_amount || 1)) * 100)); return (<div key={it.id} style={{ background: "#fff", padding: 14, borderRadius: 12, marginBottom: 12, border: initialId === it.id ? "2px solid #1877F2" : "0" }}><b>{it.title}</b><p style={{ fontSize: 13 }}>{it.description}</p><div style={{ height: 8, background: "#E4E6EB", borderRadius: 9, margin: "8px 0" }}><div style={{ width: pct + "%", height: "100%", background: "#42B72A", borderRadius: 9 }} /></div><small>Raised: {Number(it.raised_amount || 0).toLocaleString()} / {Number(it.goal_amount || 0).toLocaleString()} ({pct}%)</small><div style={{ display: "flex", gap: 8, marginTop: 8 }}><button onClick={() => setPayItem(it)} style={{ flex: 1, background: "#1877F2", color: "#fff", border: 0, padding: 8, borderRadius: 8 }}>Donate Now</button><button onClick={() => shareWa(it)} style={{ background: "#25D366", color: "#fff", border: 0, padding: "8px 12px", borderRadius: 8 }}>Share WhatsApp</button></div></div>); })}
      {payItem && <CreatorGiftModal creator={{ id: payItem.user_id, full_name: payItem.title }} postId={"foundation:" + payItem.id} onClose={() => { setPayItem(null); load(); }} />}
    </div>
  );
}
