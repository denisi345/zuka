import React, { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { uploadToR2 } from "../../lib/r2Upload";
import CreatorGiftModal from "./CreatorGiftModal";

async function uploadFoundationImg(file) {
  try { const r2 = await uploadToR2(file, "foundations"); if (r2) return r2; } catch (_) {}
  const clean = (file.name || "img.jpg").replace(/[^a-zA-Z0-9._-]/g, "");
  const path = `foundations/${Date.now()}_${clean}`;
  for (const b of ["media", "post-media", "stories", "public"]) {
    const { error } = await supabase.storage.from(b).upload(path, file, { upsert: true });
    if (!error) { const { data } = supabase.storage.from(b).getPublicUrl(path); if (data?.publicUrl) return data.publicUrl; }
  }
  return "";
}

export default function ZukaFoundations({ profile, onClose, initialId }) {
  const [items, setItems] = useState([]);
  const [payItem, setPayItem] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ title: "", desc: "", goal: "", file: null, preview: "", shareFeed: true });
  const load = async () => { const { data } = await supabase.from("zuka_foundations").select("*").order("created_at", { ascending: false }); setItems(data || []); };
  useEffect(() => { load(); }, []);

  const postToFeed = async (it) => {
    if (!profile?.id) return;
    const url = `${window.location.origin}/?foundation=${it.id}`;
    const body = `🤝 ${it.title}\n\n${it.description || ""}\n\n🎯 Goal: ${Number(it.goal_amount || 0).toLocaleString()}\n👉 Support & Donate here: ${url}`;
    const { error } = await supabase.from("posts").insert({ user_id: profile.id, content: body, image_url: it.image_url || null, media_url: it.image_url || null, media_type: it.image_url ? "image" : null, visibility: "public" });
    if (error) alert("Failed to share: " + error.message); else alert("Posted to News Feed!");
  };

  const create = async (e) => {
    e.preventDefault();
    if (!f.title || !f.goal || !profile?.id || busy) return;
    setBusy(true);
    let imgUrl = f.file ? await uploadFoundationImg(f.file) : "";
    const { data: created, error } = await supabase.from("zuka_foundations").insert({ user_id: profile.id, title: f.title, description: f.desc, goal_amount: Number(f.goal), image_url: imgUrl || null, whatsapp_phone: profile.phone || "" }).select().single();
    if (!error && created && f.shareFeed) await postToFeed(created);
    setF({ title: "", desc: "", goal: "", file: null, preview: "", shareFeed: true });
    setOpen(false); setBusy(false); load();
  };

  const shareWa = (it) => { const url = `${window.location.origin}/?foundation=${it.id}`; window.open(`https://wa.me{encodeURIComponent(it.title + "\n" + (it.description || "") + "\nSupport & donate here: " + url)}`, "_blank"); };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 13000, background: "#F0F2F5", overflowY: "auto", padding: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: 12, borderRadius: 12, marginBottom: 12 }}>
        <button onClick={onClose} style={{ border: 0, background: "none", fontWeight: 700, cursor: "pointer" }}>← Back</button>
        <b>ZUKA Foundations</b>
        <button onClick={() => setOpen(!open)} style={{ background: "#1877F2", color: "#fff", border: 0, borderRadius: 8, padding: "6px 12px", fontWeight: 600 }}>+ Create</button>
      </div>

      {open && (
        <form onSubmit={create} style={{ background: "#fff", padding: 12, borderRadius: 12, marginBottom: 12, display: "grid", gap: 8 }}>
          <input placeholder="Campaign Title" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #CCD0D5" }} required />
          <textarea placeholder="Story & instructions..." rows={3} value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #CCD0D5" }} />
          <input type="number" placeholder="Goal Amount" value={f.goal} onChange={e => setF({ ...f, goal: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #CCD0D5" }} required />
          <label style={{ fontSize: 13, color: "#1877F2", fontWeight: 600, cursor: "pointer", padding: "8px 10px", border: "1px dashed #1877F2", borderRadius: 8, textAlign: "center" }}>
            {f.file ? `Photo: ${f.file.name}` : "+ Add Campaign Photo (Recommended)"}
            <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => { const file = e.target.files?.[0] || null; setF({ ...f, file, preview: file ? URL.createObjectURL(file) : "" }); }} />
          </label>
          {f.preview && <img src={f.preview} alt="Preview" style={{ width: "100%", maxHeight: 200, objectFit: "cover", borderRadius: 8 }} />}
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <input type="checkbox" checked={f.shareFeed} onChange={e => setF({ ...f, shareFeed: e.target.checked })} />
            Share to News Feed immediately so everyone can see & donate
          </label>
          <button type="submit" disabled={busy} style={{ background: "#42B72A", color: "#fff", border: 0, padding: 10, borderRadius: 8, fontWeight: 700 }}>{busy ? "Publishing..." : "Publish Foundation"}</button>
        </form>
      )}
