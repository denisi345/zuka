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
  return null;
}
