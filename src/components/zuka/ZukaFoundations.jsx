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
  const shareWa = (it) => { const url = `${window.location.origin}/?foundation=${it.id}`; window.open(`https://wa.me{encodeURIComponent(it.title + "\n" + (it.description || "") + "\nChangia hapa: " + url)}`, "_blank"); };
  return null;
}
