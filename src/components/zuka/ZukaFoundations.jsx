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
    </div>
  );
}
