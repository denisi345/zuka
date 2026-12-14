import { isGateOpen } from "../../lib/gatekeeper";
import { safeAmount, safeText } from "../../utils/guards";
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
    const { error } = await supabase.from("posts").insert({ user_id: profile.id, content: body, image_url: it.image_url || null });
    if (error) alert("Failed to share: " + error.message); else alert("Posted to News Feed!");
  };

  const create = async (e) => {
    e.preventDefault();
    if (!isGateOpen("foundations_enabled")) return;
    const cleanTitle = safeText(f.title);
    const cleanGoal = safeAmount(f.goal);
    if (!cleanTitle || cleanGoal <= 0 || !profile?.id || busy) return;
    setBusy(true);
    let imgUrl = f.file ? await uploadFoundationImg(f.file) : "";
    const { data: created, error } = await supabase.from("zuka_foundations").insert({ user_id: profile.id, title: cleanTitle, description: safeText(f.desc), goal_amount: cleanGoal, image_url: imgUrl || null, whatsapp_phone: profile.phone || "" }).select().single();
    if (!error && created && f.shareFeed) await postToFeed(created);
    setF({ title: "", desc: "", goal: "", file: null, preview: "", shareFeed: true });
    setOpen(false); setBusy(false); load();
  };

  const shareWa = (it) => { const url = `${window.location.origin}/?foundation=${it.id}`; window.open(`https://wa.me/?text=${encodeURIComponent(it.title + "\n" + (it.description || "") + "\nSupport & donate here: " + url)}`, "_blank"); };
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
      {[...items].sort((a, b) => (b.id === initialId) - (a.id === initialId)).map(it => {
        const pct = Math.min(100, Math.round(((it.raised_amount || 0) / (it.goal_amount || 1)) * 100));
        return (
          <div key={it.id} style={{ background: "#fff", padding: 14, borderRadius: 12, marginBottom: 12, border: initialId === it.id ? "2px solid #1877F2" : "0" }}>
            {it.image_url && <img src={it.image_url} alt={it.title} style={{ width: "100%", maxHeight: 240, objectFit: "cover", borderRadius: 10, marginBottom: 10 }} />}
            <b style={{ fontSize: 16 }}>{it.title}</b>
            <p style={{ fontSize: 13, color: "#4B4F56", margin: "6px 0" }}>{it.description}</p>
            <div style={{ height: 8, background: "#E4E6EB", borderRadius: 9, margin: "8px 0" }}>
              <div style={{ width: pct + "%", height: "100%", background: "#42B72A", borderRadius: 9 }} />
            </div>
            <small style={{ color: "#65676B" }}>Raised: {Number(it.raised_amount || 0).toLocaleString()} / {Number(it.goal_amount || 0).toLocaleString()} ({pct}%)</small>
            <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
              <button onClick={() => setPayItem(it)} style={{ flex: 1, background: "#1877F2", color: "#fff", border: 0, padding: "9px 10px", borderRadius: 8, fontWeight: 700 }}>Donate Now</button>
              <button onClick={() => postToFeed(it)} style={{ background: "#E7F3FF", color: "#1877F2", border: 0, padding: "9px 10px", borderRadius: 8, fontWeight: 600 }}>Post to Feed</button>
              <button onClick={() => shareWa(it)} style={{ background: "#25D366", color: "#fff", border: 0, padding: "9px 10px", borderRadius: 8, fontWeight: 600 }}>Share Link WhatsApp</button>
            {String(it.creator_id || it.user_id || "") === String(profile?.id || "") && (<button onClick={async () => { if (!window.confirm("Delete this foundation?")) return; await supabase.from("zuka_foundations").delete().eq("id", it.id); setItems((prev) => prev.filter((x) => x.id !== it.id)); }} style={{ background: "#FEE2E2", color: "#DC2626", border: 0, padding: "9px 10px", borderRadius: 8, fontWeight: 700 }}>Delete</button>)}
            </div>
          </div>
        );
      })}
      {payItem && (
        <CreatorGiftModal
          post={{ id: "foundation:" + payItem.id, user_id: payItem.user_id, profiles: { full_name: payItem.title } }}
          currentUserId={profile?.id}
          onClose={() => { setPayItem(null); load(); }}
        />
      )}
    </div>
  );
}
