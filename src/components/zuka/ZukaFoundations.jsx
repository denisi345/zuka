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
