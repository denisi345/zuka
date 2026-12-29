import { getZukaCache, setZukaCache } from "@/lib/zukaSpeed";
import MarketplaceOrdersEscrow from './MarketplaceOrdersEscrow';
import { isGateOpen } from "../../lib/gatekeeper";
import { uploadToR2 } from "../../lib/r2Upload";
import { createPortal } from "react-dom";
import ZukaCallModal from "./ZukaCallModal";
import React, { useEffect, useState, useRef } from 'react';
import { ArrowLeft, Send, Image as ImageIcon, Search, Phone, Video, Settings, Mic, Smile, ThumbsUp, Sparkles, Plus, X, Lock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import ZukaBadge from './ZukaBadge';
import { sendZukaNotification } from './notifyHelper';

const ZUKA_AI_PEER = {
  id: 'zuka-ai',
  full_name: 'ZUKA AI',
  username: 'zuka_ai',
  is_ai: true,
  is_verified: true,
  bio: 'Your smart ZUKA assistant'
};

export default function Messenger({ currentUser, initialPeer, onOpenUserProfile }) {
  if (!isGateOpen("messenger_enabled")) return <div style={{ padding: 24, textAlign: "center", color: "#65676B" }}>ZUKA Messenger imesimamishwa kwa muda na CEO.</div>;
  const [peers, setPeers] = useState(() => getZukaCache('msg_peers', []));
  useEffect(() => { if (peers.length > 0) setZukaCache('msg_peers', peers); }, [peers]);
  const [activePeer, setActivePeer] = useState(initialPeer || null);
  useEffect(() => {
    if (!activePeer) return;
    const r = document.getElementById("root");
    const s = [document.documentElement.style.cssText, document.body.style.cssText, r ? r.style.cssText : ""];
    document.documentElement.style.cssText = "height:100%;overflow:hidden;overscroll-behavior:none;";
    document.body.style.cssText = "height:100%;overflow:hidden;overscroll-behavior:none;margin:0;";
    if (r) r.style.cssText = "height:100%;overflow:hidden;";
    return () => {
      document.documentElement.style.cssText = s[0];
      document.body.style.cssText = s[1];
      if (r) r.style.cssText = s[2];
    };
  }, [activePeer?.id]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [myNote, setMyNote] = useState('');
  const [noteModal, setNoteModal] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const AI_DEF = [{ id: 'ai-welcome', sender_id: 'zuka-ai', content: 'Hello! I am ZUKA AI. Ask me anything about news, business, coding, or life.', created_at: new Date().toISOString() }];
  const [aiHistory, setAiHistory] = useState(() => { try { const s = localStorage.getItem("zuka_ai_history"); const p = s ? JSON.parse(s) : null; return Array.isArray(p) && p.length ? p : AI_DEF; } catch (_) { return AI_DEF; } });
  useEffect(() => { try { localStorage.setItem("zuka_ai_history", JSON.stringify(aiHistory.slice(-40))); } catch (_) {} }, [aiHistory]);
  const [lastMap, setLastMap] = useState({});
  useEffect(() => { if (!currentUser?.id) return; supabase.from("messages").select("sender_id,receiver_id,content,created_at").or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`).order("created_at",{ascending:false}).limit(200).then(({data})=>{const m={};(data||[]).forEach(r=>{const pid=String(r.sender_id)===String(currentUser.id)?r.receiver_id:r.sender_id;if(!m[pid])m[pid]=r;});setLastMap(m);}); }, [currentUser?.id, messages.length]);
  const [onlineIds, setOnlineIds] = useState(() => new Set(window.__ZUKA_ONLINE_IDS__ || []));
  const isOnline = (uid) => uid === 'zuka-ai' || onlineIds.has(String(uid)) || (window.__ZUKA_ONLINE_IDS__ && window.__ZUKA_ONLINE_IDS__.has(String(uid)));
  const getActiveLabel = (p) => {
    if (!p) return '';
    if (isOnline(p.id)) return 'Active now';
    if (!p.last_seen_at) return '';
    const mins = Math.floor((Date.now() - new Date(p.last_seen_at).getTime()) / 60000);
    if (mins < 2) return 'Active now';
    if (mins < 60) return 'Active ' + mins + 'm ago';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return 'Active ' + hrs + 'h ago';
    return '';
  };
  useEffect(() => {
    const onP = (e) => setOnlineIds(new Set(e.detail || window.__ZUKA_ONLINE_IDS__ || []));
    window.addEventListener('zuka-presence', onP);
    return () => window.removeEventListener('zuka-presence', onP);
  }, []);
  const [safePayOpen, setSafePayOpen] = useState(()=>Boolean(localStorage.getItem("zuka_safepay_deal"))); const [safePayOn, setSafePayOn] = useState(true); useEffect(()=>{supabase.from("system_settings").select("safepay_enabled").eq("id",1).maybeSingle().then(({data})=>{if(data&&data.safepay_enabled===false)setSafePayOn(false);});},[]);
  const [aiTyping, setAiTyping] = useState(false);
  const [callBanner, setCallBanner] = useState("");
  const [activeCall, setActiveCall] = useState(null);
  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (initialPeer) setActivePeer(initialPeer);
  }, [initialPeer]);

  useEffect(() => {
    loadPeers();
  }, [currentUser?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiHistory, activePeer]);

  async function loadPeers() {
    let list = [];
    try {
      const { data } = await supabase.from('profiles').select('*').limit(40);
      if (Array.isArray(data)) {
        list = data.filter((p) => String(p.id) !== String(currentUser?.id));
      }
    } catch (_) {}

    setPeers(list);
  }

  useEffect(() => { if (!activePeer || activePeer.is_ai || !currentUser?.id) return; try { const c = JSON.parse(localStorage.getItem(`zuka_chat_${currentUser.id}_${activePeer.id}`) || "[]"); if (Array.isArray(c) && c.length) setMessages(c); } catch (_) {} loadThread(); const iv = setInterval(loadThread, 4000); const ch = supabase.channel("zuka-rt-"+currentUser.id).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages"},()=>loadThread()).subscribe(); return () => { clearInterval(iv); supabase.removeChannel(ch); }; }, [activePeer?.id, currentUser?.id]);

  async function loadThread() {
    try {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${activePeer.id}),and(sender_id.eq.${activePeer.id},receiver_id.eq.${currentUser.id})`)
        .order('created_at', { ascending: true });
      setMessages(Array.isArray(data) ? data : []); if (Array.isArray(data) && data.length) { supabase.from('messages').update({is_read:true}).eq('receiver_id',currentUser.id).eq('sender_id',activePeer.id).eq('is_read',false).then(()=>{ try { window.dispatchEvent(new Event('zuka:messages-read')); } catch (_) {} }); try { localStorage.setItem(`zuka_chat_${currentUser.id}_${activePeer.id}`, JSON.stringify(data.slice(-80))); } catch (_) {} }
    } catch (_) {}
  }

  async function sendTextOrThumbs(customText) {
    const contentToSend = (customText !== undefined ? customText : text).trim();
    if (!contentToSend || !activePeer) return;
    if (customText === undefined) setText('');

    if (activePeer.is_ai) {
      const userMsg = { id: "u-" + Date.now(), sender_id: currentUser?.id || "me", content: contentToSend, created_at: new Date().toISOString() };
      const nextHistory = [...aiHistory, userMsg];
      setAiHistory(nextHistory);
      setAiTyping(true);
      try {
        const res = await fetch("/api/zuka-ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: nextHistory })
        });
        const data = await res.json();
        setAiHistory((prev) => [...prev, { id: "ai-" + Date.now(), sender_id: "zuka-ai", content: data.reply || "No response.", created_at: new Date().toISOString() }]);
      } catch (_) {
        setAiHistory((prev) => [...prev, { id: "ai-" + Date.now(), sender_id: "zuka-ai", content: "Could not reach ZUKA AI right now.", created_at: new Date().toISOString() }]);
      }
      setAiTyping(false);
      return;
    }

    const tempMsg = { id: `tmp-${Date.now()}`, sender_id: currentUser?.id, receiver_id: activePeer.id, content: contentToSend, created_at: new Date().toISOString() };
    setMessages((prev) => { const next = [...prev, tempMsg]; try { if (currentUser?.id && activePeer?.id) localStorage.setItem(`zuka_chat_${currentUser.id}_${activePeer.id}`, JSON.stringify(next.slice(-80))); } catch (_) {} return next; });
    if (currentUser?.id && activePeer.id !== 'zuka-official') {
      try {
        await supabase.from('messages').insert({ sender_id: currentUser.id, receiver_id: activePeer.id, content: contentToSend });
        sendZukaNotification({
          receiverId: activePeer.id,
          senderId: currentUser.id,
          type: 'message',
          message: `New message from ${currentUser.full_name || currentUser.username || 'a friend'}: "${contentToSend.slice(0, 60)}"`
        });
      } catch (_) {}
    }
  }

  async function handleImagePick(e) {
    const file = e.target.files?.at(0) || null;
    e.target.value = "";
    if (!file || !activePeer) return;
    if (activePeer.is_ai) {
      const previewUrl = URL.createObjectURL(file);
      const reader = new FileReader();
      reader.onload = async () => {
        const result = String(reader.result || "");
        const base64 = result.split(",").at(1) || "";
        const userMsg = {
          id: "u-" + Date.now(),
          sender_id: currentUser?.id || "me",
          content: "[photo]" + previewUrl,
          imageBase64: base64,
          imageMime: file.type || "image/jpeg",
          created_at: new Date().toISOString()
        };
        const nextHistory = [...aiHistory, userMsg];
        setAiHistory(nextHistory);
        setAiTyping(true);
        try {
          const res = await fetch("/api/zuka-ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: nextHistory })
          });
          const data = await res.json();
          setAiHistory((prev) => [...prev, { id: "ai-" + Date.now(), sender_id: "zuka-ai", content: data.reply || "No response.", created_at: new Date().toISOString() }]);
        } catch (_) {
          setAiHistory((prev) => [...prev, { id: "ai-" + Date.now(), sender_id: "zuka-ai", content: "Could not analyze image right now.", created_at: new Date().toISOString() }]);
        }
        setAiTyping(false);
      };
      reader.readAsDataURL(file);
      return;
    }
    let url = URL.createObjectURL(file);
    const clean = (file.name || "chat.jpg").replace(/[^a-zA-Z0-9._-]/g, "");
    const path = `chat/${Date.now()}_${clean}`;
    try { const r2Chat = await uploadToR2(file, "chat"); if (r2Chat) { await sendTextOrThumbs(`[photo]${r2Chat}`); return; } } catch (_) {}
      for (const bucket of ["media", "posts", "public"]) {
      const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
      if (!error) {
        const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
        if (pub?.publicUrl) { url = pub.publicUrl; break; }
      }
    }
    await sendTextOrThumbs(`[photo]${url}`);
  }
  const thread = activePeer?.is_ai ? aiHistory : messages;
  const filteredPeers = peers.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (p.full_name || '').toLowerCase().includes(q) || (p.username || '').toLowerCase().includes(q);
  });

  if (activePeer) {
    const peerName = activePeer.full_name || activePeer.username || 'ZUKA Member';
    return createPortal((
      <div style={{ display: "flex", flexDirection: "column", position: "fixed", top: 0, bottom: 0, left: 0, right: 0, height: "100%", zIndex: 9999, backgroundColor: "#FFFFFF", overflow: "hidden" }}>
        {activeCall && <ZukaCallModal currentUser={currentUser} peer={activeCall.peer} mode={activeCall.mode} onClose={() => setActiveCall(null)} />}
        {callBanner && (
          <div style={{ position: 'fixed', top: '112px', left: '50%', transform: 'translateX(-50%)', zIndex: 80, backgroundColor: '#1877F2', color: '#FFFFFF', padding: '8px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {callBanner}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #E4E6EB', backgroundColor: '#FFFFFF' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <button type="button" onClick={() => setActivePeer(null)} style={{ background: 'none', border: 'none', padding: '4px', cursor: 'pointer', color: '#050505' }}>
              <ArrowLeft size={22} />
            </button>
            <div style={{ position: "relative", width: "38px", height: "38px", flexShrink: 0 }}>
    <div style={{ width: "38px", height: "38px", borderRadius: "50%", backgroundColor: "#1877F2", color: "#FFFFFF", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
              {activePeer.is_ai ? <Sparkles size={19} /> : activePeer.avatar_url ? <img src={activePeer.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : peerName.charAt(0).toUpperCase()}
              </div>
    {isOnline(activePeer.id) && <span style={{ position: "absolute", bottom: "0px", right: "0px", width: "11px", height: "11px", borderRadius: "50%", backgroundColor: "#31A24C", border: "2px solid #FFFFFF", zIndex: 5 }} />}
  </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '17px', color: '#050505', display: 'flex', alignItems: 'center' }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{peerName}</span>
                <ZukaBadge userId={activePeer.id} verified={activePeer.is_verified} size={15} />
              </div>
              <div style={{ fontSize: '11px', color: '#65676B' }}>{getActiveLabel(activePeer)}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#050505' }}>
            <button type="button" onClick={() => { if (!activePeer.is_ai) setActiveCall({ peer: activePeer, mode: "audio" }); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#050505', padding: '4px' }}>
              <Phone size={20} fill="#050505" />
            </button>
            <button type="button" onClick={() => { if (!activePeer.is_ai) setActiveCall({ peer: activePeer, mode: "video" }); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#050505', padding: '4px' }}>
              <Video size={22} fill="#050505" />
            </button>
            <button type="button" onClick={() => onOpenUserProfile && !activePeer.is_ai && onOpenUserProfile(activePeer)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#050505', padding: '4px' }}>
              <Settings size={20} />
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch', padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '14px 16px 18px' }}>
            <div style={{ width: '82px', height: '82px', borderRadius: '50%', backgroundColor: '#1877F2', color: '#FFFFFF', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '30px', marginBottom: '10px', border: '2px solid #E4E6EB' }}>
              {activePeer.is_ai ? <Sparkles size={36} /> : activePeer.avatar_url ? <img src={activePeer.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : peerName.charAt(0).toUpperCase()}
            </div>
            <div style={{ fontWeight: 800, fontSize: '20px', color: '#050505', display: 'flex', alignItems: 'center' }}>
              <span>{peerName}</span>
              <ZukaBadge userId={activePeer.id} verified={activePeer.is_verified} size={18} />
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#050505', marginTop: '3px' }}>
              {activePeer.is_ai ? 'Official ZUKA AI Assistant' : "You're friends on ZUKA"}
            </div>
            {activePeer.location && <div style={{ fontSize: '12px', color: '#65676B', marginTop: '2px' }}>Lives in {activePeer.location}</div>}
            {!activePeer.is_ai && (
              <button
                type="button"
                onClick={() => onOpenUserProfile && onOpenUserProfile(activePeer)}
                style={{ marginTop: '10px', padding: '7px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#E4E6EB', color: '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}
              >
                View profile
              </button>
            )}
            <div style={{ marginTop: '16px', fontSize: '11px', color: '#65676B', maxWidth: '290px', lineHeight: '1.4', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
              <Lock size={12} /> <span>Messages and calls are secured with end-to-end encryption.</span>
            </div>
          </div>
{thread.length === 0 && !activePeer?.is_ai && (() => {
  const first = String(peerName || 'there').trim().split(/\s+/)[0];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '24px', marginBottom: '8px' }}>
      <div style={{ fontSize: '13.5px', color: '#65676B', marginBottom: '12px' }}>Tap a message to send it.</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px' }}>
        {['Hey 👋', `Hello, ${first}!`, `Hi ${first}!`].map((msg) => (
          <button key={msg} type="button" onClick={() => { setText(msg); setTimeout(() => sendTextOrThumbs(msg), 20); }} style={{ backgroundColor: '#FFFFFF', border: '1px solid #E4E6EB', borderRadius: '20px', padding: '8px 16px', fontSize: '15px', fontWeight: 600, color: '#050505', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', cursor: 'pointer' }}>{msg}</button>
        ))}
      </div>
    </div>
  );
})()}

          {thread.map((m, idx) => {
            const mine = String(m.sender_id) === String(currentUser?.id) || m.sender_id === 'me';
            const isPhoto = typeof m.content === 'string' && m.content.startsWith('[photo]');
            const photoSrc = isPhoto ? m.content.replace('[photo]', '') : '';
            return (
              <div key={m.id} onContextMenu={async (e) => { e.preventDefault(); if (!window.confirm(mine ? 'Unsend this message?' : 'Remove this message?')) return; try { const d = JSON.parse(localStorage.getItem('zuka_deleted_msgs') || '[]'); d.push(String(m.id)); localStorage.setItem('zuka_deleted_msgs', JSON.stringify(d)); } catch {} await supabase.from('messages').delete().eq('id', m.id); setMessages((prev) => { const next = prev.filter((x) => x.id !== m.id); try { localStorage.setItem(`zuka_chat_${currentUser.id}_${activePeer.id}`, JSON.stringify(next)); } catch {} return next; }); }} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: activePeer?.is_ai ? '88%' : '75%', display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', justifyContent: mine ? 'flex-end' : 'flex-start', gap: '6px' }}>
                {!mine && (
                  <div style={{ width: '26px', height: '26px', borderRadius: '50%', backgroundColor: '#1877F2', color: '#FFFFFF', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, flexShrink: 0 }}>
                    {activePeer.avatar_url ? <img src={activePeer.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : peerName.charAt(0).toUpperCase()}
                  </div>
                )}
                {isPhoto ? (
                  <img src={photoSrc} alt="" style={{ maxWidth: '220px', borderRadius: '16px' }} />
                ) : (
                  <div style={{ backgroundColor: mine ? '#0084FF' : '#F0F2F5', color: mine ? '#FFFFFF' : '#050505', padding: '10px 15px', borderRadius: '18px', fontSize: '16.5px', lineHeight: '1.45' }}>
                    <span style={{ whiteSpace: "pre-wrap" }}>{String(m.content||"").split(/(\*\*[^*]+\*\*)/g).map((p,i)=>p.startsWith("**")&&p.endsWith("**")?<strong key={i}>{p.slice(2,-2)}</strong>:p)}</span>
                  </div>
                )}
{mine && idx === thread.reduce((acc, x, i) => (String(x.sender_id) === String(currentUser?.id) || x.sender_id === "me" ? i : acc), -1) && !activePeer?.is_ai && (
  <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-end', marginTop: '3px', paddingRight: '2px' }}>
    {String(m.id||'').startsWith('temp-') ? (
      <span title="Sending" style={{ width: '14px', height: '14px', borderRadius: '50%', border: '1.5px solid #BCC0C4', display: 'inline-block' }} />
    ) : m.is_read ? (
      activePeer?.avatar_url ? (
        <img src={activePeer.avatar_url} alt="Seen" style={{ width: '15px', height: '15px', borderRadius: '50%', objectFit: 'cover' }} />
      ) : (
        <span title="Seen" style={{ width: '15px', height: '15px', borderRadius: '50%', backgroundColor: '#1877F2', color: '#fff', fontSize: '9px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{(activePeer?.full_name||activePeer?.username||'U')[0].toUpperCase()}</span>
      )
    ) : isOnline(activePeer.id) ? (
      <svg title="Delivered" width="15" height="15" viewBox="0 0 16 16" fill="#BCC0C4"><path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm3.78 6.28-4.5 4.5a.75.75 0 0 1-1.06 0l-2-2a.75.75 0 1 1 1.06-1.06l1.47 1.47 3.97-3.97a.75.75 0 1 1 1.06 1.06z"/></svg>
    ) : (
      <svg title="Sent" width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="#BCC0C4" strokeWidth="1.5"/><path d="M5.2 8.2l1.9 1.9 3.7-3.9" stroke="#BCC0C4" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
    )}
  </div>
)}


              </div>
            );
          })}
          {aiTyping && <div style={{ alignSelf: 'flex-start', backgroundColor: '#F0F2F5', color: '#65676B', padding: '8px 14px', borderRadius: '18px', fontSize: '13px' }}>ZUKA AI is typing...</div>}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); sendTextOrThumbs(); }} style={{ display: 'flex', alignItems: 'center', gap: '8px', borderTop: '1px solid #E4E6EB', backgroundColor: '#FFFFFF', flexShrink: 0, padding: '6px 10px', boxSizing: 'border-box' }}>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleImagePick} style={{ display: 'none' }} />
          <button type="button" onClick={() => fileRef.current?.click()} style={{ background: 'none', border: 'none', color: '#0084FF', padding: '4px', cursor: 'pointer' }}>
            <ImageIcon size={22} />
          </button>
          <button type="button" onClick={() => { setCallBanner('Voice message ready'); setTimeout(() => setCallBanner(''), 1800); }} style={{ background: 'none', border: 'none', color: '#0084FF', padding: '4px', cursor: 'pointer' }}>
            <Mic size={22} />
          </button>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', backgroundColor: '#F0F2F5', borderRadius: '20px', minHeight: '38px', maxHeight: '110px', padding: '6px 10px 6px 14px', minWidth: 0 }}>
            <textarea rows={1} value={text} onChange={(e) => { setText(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 96) + "px"; }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendTextOrThumbs(); e.target.style.height = "auto"; } }} placeholder="Message" style={{ flex: 1, minWidth: 0, width: "100%", border: "none", background: "transparent", fontSize: "15px", lineHeight: "1.35", outline: "none", color: "#050505", resize: "none", maxHeight: "96px", overflowY: "auto", fontFamily: "inherit", padding: 0 }} />
            <button type="button" onClick={() => setText((prev) => `${prev}😊`)} style={{ background: 'none', border: 'none', color: '#0084FF', padding: '2px', cursor: 'pointer', display: 'flex' }}>
              <Smile size={20} />
            </button>
          </div>
          {text.trim() ? (
            <button type="submit" style={{ background: 'none', border: 'none', color: '#0084FF', padding: '4px', cursor: 'pointer', display: 'flex' }}>
              <Send size={22} />
            </button>
          ) : (
            <button type="button" onClick={() => sendTextOrThumbs('👍')} style={{ background: 'none', border: 'none', color: '#0084FF', padding: '4px', cursor: 'pointer', display: 'flex' }}>
              <ThumbsUp size={22} fill="#0084FF" />
            </button>
          )}
        </form>
      </div>
    ), document.body);
  }
  const myInitial = (currentUser?.full_name || currentUser?.username || 'Z').charAt(0).toUpperCase();

  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 98px)', paddingBottom: '88px', position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px 8px' }}>
        <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: '#050505' }}>Messages</h2>
        <style>{`@keyframes zukaGoldShimmer{0%,100%{background-position:0% 50%;box-shadow:0 0 8px rgba(245,158,11,0.45);transform:scale(1)}50%{background-position:100% 50%;box-shadow:0 0 18px rgba(255,215,0,0.95);transform:scale(1.04)}}`}</style>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {safePayOn && <button type="button" onClick={() => setSafePayOpen(true)} style={{ background: 'linear-gradient(110deg, #D97706 0%, #FBBF24 45%, #FEF08A 55%, #D97706 100%)', backgroundSize: '200% 200%', animation: 'zukaGoldShimmer 2.4s ease-in-out infinite', border: '1px solid #FDE047', borderRadius: '999px', padding: '7px 13px', display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', color: '#1F1300', fontWeight: 800, fontSize: '13px', letterSpacing: '0.2px' }}>
            <span>🛡️</span><span>Safe-Pay</span></button>}
          <button type="button" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search messages" style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#F0F2F5', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#050505' }}>
            <Search size={19} />
          </button>
        </div>
        {safePayOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '14px' }}>
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '460px', maxHeight: '85vh', overflowY: 'auto', padding: '14px', boxShadow: '0 12px 36px rgba(0,0,0,0.28)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', paddingBottom: '8px', borderBottom: '1px solid #E4E6EB' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '17px', color: '#B45309' }}><span>🛡️</span><span>ZUKA Safe-Pay Escrow</span></div>
                <button type="button" onClick={() => setSafePayOpen(false)} style={{ backgroundColor: '#F0F2F5', border: 'none', borderRadius: '50%', width: '32px', height: '32px', fontWeight: 800, cursor: 'pointer' }}>✕</button>
              </div>
              <MarketplaceOrdersEscrow userId={currentUser?.id} />
            </div>
          </div>
        )}
      </div>

      {searchOpen && (
        <div style={{ padding: '0 14px 10px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Messenger..."
            style={{ width: '100%', padding: '9px 14px', borderRadius: '20px', border: 'none', backgroundColor: '#F0F2F5', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
      )}

      <div style={{ display: 'flex', gap: '14px', overflowX: 'auto', padding: '8px 14px 12px', scrollbarWidth: 'none' }}>
        <div onClick={() => { setNoteDraft(myNote); setNoteModal(true); }} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '64px', flexShrink: 0, cursor: 'pointer', position: 'relative' }}>
          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E4E6EB', borderRadius: '12px', padding: '3px 7px', fontSize: '10px', color: '#65676B', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', marginBottom: '-6px', zIndex: 2, maxWidth: '64px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {myNote || 'Share a note...'}
          </div>
          <div style={{ width: '54px', height: '54px', borderRadius: '50%', backgroundColor: '#E4E6EB', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '20px', color: '#050505' }}>
            {currentUser?.avatar_url ? <img src={currentUser.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : myInitial}
          </div>
          <span style={{ fontSize: '11px', color: '#65676B', marginTop: '4px' }}>Your note</span>
        </div>

        {peers.map((p) => {
          const pName = (p.full_name || p.username || "Friend").split(" ").at(0) || "Friend";
          return (
            <div key={`active-${p.id}`} onClick={() => setActivePeer(p)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '64px', flexShrink: 0, cursor: 'pointer', paddingTop: '12px' }}>
              <div style={{ position: "relative", width: "54px", height: "54px" }}>
    <div style={{ width: "54px", height: "54px", borderRadius: "50%", backgroundColor: "#1877F2", color: "#FFFFFF", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "20px" }}>
                {p.avatar_url ? <img src={p.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : pName.charAt(0).toUpperCase()}
                </div>
    {isOnline(p.id) && <span style={{ position: "absolute", bottom: "1px", right: "1px", width: "14px", height: "14px", borderRadius: "50%", backgroundColor: "#31A24C", border: "2.5px solid #FFFFFF", zIndex: 5 }} />}
  </div>
              <span style={{ fontSize: '13.5px', fontWeight: 500, color: '#050505', marginTop: '5px', maxWidth: '62px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pName}</span>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div onClick={() => setActivePeer(ZUKA_AI_PEER)} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', cursor: 'pointer' }}>
          <div style={{ width: '54px', height: '54px', borderRadius: '50%', background: 'linear-gradient(135deg, #0084FF, #A033FF)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Sparkles size={26} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '18px', color: '#050505', display: 'flex', alignItems: 'center' }}>
              <span>ZUKA AI</span>
              <ZukaBadge size={15} />
            </div>
            <div style={{ fontSize: '16px', color: '#65676B', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Ask ZUKA AI anything · Tap to chat
            </div>
          </div>
        </div>

        {filteredPeers.map((peer) => {
          const name = peer.full_name || peer.username || 'ZUKA Member';
          return (
            <div key={peer.id} onContextMenu={async (e) => { e.preventDefault(); if (!window.confirm(`Delete chat with ${name}?`)) return; await supabase.from('messages').delete().or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${peer.id}),and(sender_id.eq.${peer.id},receiver_id.eq.${currentUser.id})`); setLastMap((prev) => { const n = { ...prev }; delete n[peer.id]; return n; }); try { localStorage.removeItem(`zuka_chat_${currentUser.id}_${peer.id}`); } catch {} }} onClick={() => { setLastMap((prev) => prev[peer.id] ? { ...prev, [peer.id]: { ...prev[peer.id], is_read: true } } : prev); setActivePeer(peer); }} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', cursor: 'pointer' }}>
              <div style={{ position: "relative", width: "54px", height: "54px", flexShrink: 0 }}>
    <div style={{ width: "54px", height: "54px", borderRadius: "50%", backgroundColor: "#E4E6EB", color: "#050505", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "20px" }}>
                {peer.avatar_url ? <img src={peer.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : name.charAt(0).toUpperCase()}
                </div>
    {isOnline(peer.id) && <span style={{ position: "absolute", bottom: "1px", right: "1px", width: "14px", height: "14px", borderRadius: "50%", backgroundColor: "#31A24C", border: "2.5px solid #FFFFFF", zIndex: 5 }} />}
  </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '18px', color: '#050505', display: 'flex', alignItems: 'center' }}>
                  <span>{name}</span>
                  <ZukaBadge userId={peer.id} verified={peer.is_verified} size={15} />
                </div>
                <div style={{ fontSize: '13px', color: '#65676B', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {(()=>{const lm=lastMap[peer.id];if(!lm)return(getActiveLabel(peer) ? "Tap to start chatting · " + getActiveLabel(peer) : "Tap to start chatting");const t=String(lm.content||"").startsWith("[photo]")?"Sent a photo":lm.content;return(String(lm.sender_id)===String(currentUser?.id)?"You: ":"")+t;})()}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ position: 'fixed', right: '16px', bottom: '18px', zIndex: 30, display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
        <button type="button" onClick={() => setActivePeer(ZUKA_AI_PEER)} aria-label="ZUKA AI" style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#FFFFFF', border: '1px solid #E4E6EB', boxShadow: '0 3px 12px rgba(0,0,0,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0084FF', cursor: 'pointer' }}>
          <Sparkles size={22} />
        </button>
        <button type="button" onClick={() => setSearchOpen(true)} aria-label="New message" style={{ width: '52px', height: '52px', borderRadius: '50%', backgroundColor: '#0084FF', border: 'none', boxShadow: '0 4px 14px rgba(0,132,255,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', cursor: 'pointer' }}>
          <Plus size={26} />
        </button>
      </div>

      {noteModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 70, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <form onSubmit={(e) => { e.preventDefault(); setMyNote(noteDraft.trim()); setNoteModal(false); }} style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', padding: '16px', width: '100%', maxWidth: '340px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '16px', color: '#050505' }}>Your Messenger Note</strong>
              <button type="button" onClick={() => setNoteModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <input type="text" maxLength={60} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Share a thought (60 chars)..." style={{ padding: '10px', borderRadius: '10px', border: '1px solid #CED0D4', fontSize: '14px' }} />
            <button type="submit" style={{ backgroundColor: '#0084FF', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 700, cursor: 'pointer' }}>Share Note</button>
          </form>
        </div>
      )}
    </div>
  );
}
