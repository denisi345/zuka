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
