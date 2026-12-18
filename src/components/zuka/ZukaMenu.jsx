import { ZUKA_LANGS, useZukaLang } from "@/lib/i18n";
import { isGateOpen } from "../../lib/gatekeeper";
import { Wallet, Heart } from "lucide-react";
import React, { useState } from 'react';
import { Users, Film, Store, MessageCircle, Sparkles, Newspaper, Calendar, Flag, Bookmark, Settings, HelpCircle, ChevronDown, ChevronUp, Moon, Sun, LogOut, X } from 'lucide-react';
import ZukaBadge from './ZukaBadge';
import BlueTickModal from './BlueTickModal';
import CreatorWalletModal from './CreatorWalletModal';
import BoostModal from './BoostModal';
import { TrendingUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function ZukaMenu({ profile, onClose, onNavigateTab, onOpenProfile, onOpenAI, onLogout }) {
  const { lang, setLang, t } = useZukaLang();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => document.documentElement.style.filter === 'invert(1) hue-rotate(180deg)');
  const [infoNotice, setInfoNotice] = useState('');
  const [inviteCopied, setInviteCopied] = useState(false);
  const inviteUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/?ref=${profile?.id || ""}`;
  const [blueTickOpen, setBlueTickOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [boostTarget, setBoostTarget] = useState(null);
  const [boostPickerOpen, setBoostPickerOpen] = useState(false);
  const [userPosts, setUserPosts] = useState([]);
  async function handleOpenMenuBoost() {
    if (!profile?.id) return;
    const { data } = await supabase.from("posts").select("id, content, image_url, video_url, created_at").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(20);
    setUserPosts(Array.isArray(data) ? data : []);
    setBoostPickerOpen(true);
  }

  const name = profile?.full_name || profile?.username || 'ZUKA Member';

  React.useEffect(() => { const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = prev; }; }, []);
  function toggleDarkMode() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.style.filter = next ? 'invert(1) hue-rotate(180deg)' : ''; let st = document.getElementById('zuka-dark-media'); if (next) { if (!st) { st = document.createElement('style'); st.id = 'zuka-dark-media'; st.textContent = 'img, video { filter: invert(1) hue-rotate(180deg) !important; }'; document.head.appendChild(st); } } else if (st) { st.remove(); }
  }

  const shortcuts = [
    { label: 'Creator Wallet', desc: 'Earnings & payouts', icon: <Wallet size={22} color="#1877F2" />, action: () => setWalletOpen(true) },
    { label: 'Get Verified', desc: 'Blue tick verification', icon: <ZukaBadge size={22} />, action: () => setBlueTickOpen(true) },
    { label: 'Boost Post', desc: 'Promote posts & grow reach', icon: <TrendingUp size={22} color="#1877F2" />, action: handleOpenMenuBoost },
    { label: 'Friends', desc: 'Find & manage friends', icon: <Users size={22} color="#1877F2" />, action: () => { onNavigateTab('friends'); onClose(); } },
    { label: 'Reels', desc: 'Short vertical videos', icon: <Film size={22} color="#F3425F" />, action: () => { onNavigateTab('reels'); onClose(); } },
    { label: 'Marketplace', desc: 'Buy & sell near you', icon: <Store size={22} color="#1877F2" />, action: () => { onNavigateTab('marketplace'); onClose(); } },
    { label: 'Messenger', desc: 'Chat with friends', icon: <MessageCircle size={22} color="#A033FF" />, action: () => { onNavigateTab('messenger'); onClose(); } },
    { label: 'ZUKA AI', desc: 'Ask anything instantly', icon: <Sparkles size={22} color="#42B72A" />, action: () => { if (onOpenAI) onOpenAI(); else onNavigateTab('messenger'); onClose(); } },
    { label: 'Feeds', desc: 'Latest posts & news', icon: <Newspaper size={22} color="#F7B928" />, action: () => { onNavigateTab('feed'); onClose(); } },
    { label: "Saved", desc: "Saved posts & photos", icon: <Bookmark size={22} color="#A033FF" />, action: () => { onNavigateTab("saved"); onClose(); } },
    { label: "Groups", desc: "Connect with communities", icon: <Users size={22} color="#1877F2" />, action: () => { onNavigateTab("groups"); onClose(); } },
    { label: "Pages", desc: "Business & creator pages", icon: <Flag size={22} color="#F3425F" />, action: () => { onNavigateTab("pages"); onClose(); } },
    { label: "Foundations", desc: "Global fundraisers & support", icon: <Heart size={22} color="#E41E3F" />, action: () => { onNavigateTab("foundations"); onClose(); } },
    { label: "Events", desc: "Upcoming events & meetups", icon: <Calendar size={22} color="#F3425F" />, action: () => { onNavigateTab("events"); onClose(); } }
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 55, backgroundColor: '#F0F2F5', overflowY: 'auto', paddingBottom: '36px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto', padding: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: '#050505' }}>Menu</h2>
          <button type="button" onClick={onClose} aria-label="Close Menu" style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#E4E6EB', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#050505' }}>
            <X size={20} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => { onOpenProfile(); onClose(); }}
          style={{ width: '100%', backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '12px', border: '1px solid #E4E6EB', display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left', cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', marginBottom: '14px' }}
        >
          <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: '#1877F2', color: '#FFFFFF', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '18px', flexShrink: 0 }}>
            {profile?.avatar_url ? <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : name.charAt(0).toUpperCase()}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '16px', color: '#050505', display: 'flex', alignItems: 'center' }}>
              <span>{name}</span>
              <ZukaBadge userId={profile?.id} verified={profile?.is_verified} size={16} />
            </div>
            <div style={{ fontSize: '13px', color: '#65676B', marginTop: '2px' }}>See your profile</div>
          </div>
        </button>

        {isGateOpen("invites_enabled") && <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "12px", border: "1px solid #E4E6EB", marginBottom: "14px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}><div><div style={{ fontWeight: 800, fontSize: "14px", color: "#050505" }}>Invite Friends & Creators</div><div style={{ fontSize: "12px", color: "#65676B" }}>Share your ZUKA link & grow together</div></div><div style={{ display: "flex", gap: "6px", flexShrink: 0 }}><button type="button" onClick={() => { window.location.href = "whatsapp://send?text=" + encodeURIComponent("Join me on ZUKA! " + inviteUrl); }} style={{ backgroundColor: "#25D366", color: "#FFFFFF", border: "none", borderRadius: "8px", padding: "7px 11px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>WhatsApp</button><button type="button" onClick={() => { navigator.clipboard?.writeText(inviteUrl); setInviteCopied(true); setTimeout(() => setInviteCopied(false), 2000); }} style={{ backgroundColor: "#E7F3FF", color: "#1877F2", border: "none", borderRadius: "8px", padding: "7px 11px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>{inviteCopied ? "Copied!" : "Copy"}</button></div></div>}
        <div style={{ fontSize: '14px', fontWeight: 700, color: '#65676B', marginBottom: '8px', paddingLeft: '2px' }}>All shortcuts</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
          {shortcuts.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={s.action}
              style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '12px', border: '1px solid #E4E6EB', textAlign: 'left', cursor: 'pointer', boxShadow: '0 1px 2px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '6px' }}
            >
              <div>{s.icon}</div>
              <div style={{ fontWeight: 700, fontSize: '15px', color: '#050505' }}>{s.label}</div>
              <div style={{ fontSize: '11px', color: '#65676B' }}>{s.desc}</div>
            </button>
          ))}
        </div>
        
        <div style={{ borderTop: '1px solid #CED0D4', paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <button type="button" onClick={() => setHelpOpen(!helpOpen)} style={{ width: '100%', padding: '12px 6px', background: 'none', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, fontSize: '16px', color: '#050505', cursor: 'pointer' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><HelpCircle size={22} color="#65676B" /> {t("helpSupport")}</span>
            {helpOpen ? <ChevronUp size={20} color="#65676B" /> : <ChevronDown size={20} color="#65676B" />}
          </button>
          {helpOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingBottom: '6px' }}>
              <button type="button" onClick={() => setInfoNotice(infoNotice === 'help' ? '' : 'help')} style={{ backgroundColor: '#FFFFFF', padding: '11px 14px', borderRadius: '10px', border: '1px solid #E4E6EB', textAlign: 'left', fontWeight: 600, fontSize: '14px', color: '#050505', cursor: 'pointer' }}>Help Center</button>
              {infoNotice === 'help' && (<div style={{ backgroundColor: '#E7F3FF', color: '#050505', padding: '12px', borderRadius: '10px', fontSize: '13px', position: 'relative' }}><button type="button" onClick={() => setInfoNotice('')} style={{ position: 'absolute', top: '8px', right: '10px', border: 'none', background: 'none', fontWeight: 700, cursor: 'pointer' }}>✕</button><div style={{ fontWeight: 700, color: '#1877F2', marginBottom: '4px' }}>ZUKA Help Center</div><div>{lang === 'sw' ? 'Kwa msaada kuhusu Safe-Pay, malipo, au akaunti yako, wasiliana na ZUKA AI au timu ya ZUKA Official (support@zukaworld.app).' : 'For assistance with Safe-Pay, payments, or your account, contact ZUKA AI or ZUKA Official support (support@zukaworld.app).'}</div></div>)}
              <button type="button" onClick={() => setInfoNotice(infoNotice === 'terms' ? '' : 'terms')} style={{ backgroundColor: '#FFFFFF', padding: '11px 14px', borderRadius: '10px', border: '1px solid #E4E6EB', textAlign: 'left', fontWeight: 600, fontSize: '14px', color: '#050505', cursor: 'pointer' }}>Terms & Policies</button>
              {infoNotice === 'terms' && (<div style={{ backgroundColor: '#FFFFFF', color: '#050505', padding: '12px', borderRadius: '10px', border: '1px solid #E4E6EB', fontSize: '13px', position: 'relative' }}><button type="button" onClick={() => setInfoNotice('')} style={{ position: 'absolute', top: '8px', right: '10px', border: 'none', background: 'none', fontWeight: 700, cursor: 'pointer' }}>✕</button><div style={{ fontWeight: 700, color: '#1877F2', marginBottom: '4px' }}>ZUKA Terms & Privacy Policy</div><div>{lang === 'sw' ? 'ZUKA inalinda faragha yako na miamala ya Safe-Pay kupitia mfumo wa Escrow. Watumiaji wanapaswa kuchapisha maudhui salama na kuheshimu sheria za jamii.' : 'ZUKA protects your privacy and Safe-Pay transactions using secure Escrow. Users agree to share lawful content and follow ZUKA community standards.'}</div></div>)}
            </div>
          )}
          <button type="button" onClick={() => setSettingsOpen(!settingsOpen)} style={{ width: '100%', padding: '12px 6px', borderTop: '1px solid #CED0D4', background: 'none', borderLeft: 'none', borderRight: 'none', borderBottom: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, fontSize: '16px', color: '#050505', cursor: 'pointer' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Settings size={22} color="#65676B" /> {t("settingsPrivacy")}</span>
            {settingsOpen ? <ChevronUp size={20} color="#65676B" /> : <ChevronDown size={20} color="#65676B" />}
          </button>
          {settingsOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingBottom: '6px' }}>
              <button type="button" onClick={() => { onOpenProfile(); onClose(); }} style={{ backgroundColor: '#FFFFFF', padding: '11px 14px', borderRadius: '10px', border: '1px solid #E4E6EB', textAlign: 'left', fontWeight: 600, fontSize: '14px', color: '#050505', cursor: 'pointer' }}>Account Settings & Profile</button>
              <button type="button" onClick={toggleDarkMode} style={{ backgroundColor: '#FFFFFF', padding: '11px 14px', borderRadius: '10px', border: '1px solid #E4E6EB', textAlign: 'left', fontWeight: 600, fontSize: '14px', color: '#050505', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
                <span>Dark Mode</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#1877F2', fontWeight: 700 }}>{darkMode ? <><Sun size={16} /> On</> : <><Moon size={16} /> Off</>}</span>
              </button>
            </div>
          )}

          <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "12px", marginBottom: "10px", border: "1px solid #E4E6EB" }}><div style={{ fontWeight: 700, fontSize: "14px", marginBottom: "8px", color: "#050505" }}>🌐 {t("language")}</div><div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>{ZUKA_LANGS.map((l) => (<button key={l.code} type="button" onClick={() => setLang(l.code)} style={{ padding: "5px 10px", borderRadius: "999px", border: lang === l.code ? "1px solid #1877F2" : "1px solid #E4E6EB", backgroundColor: lang === l.code ? "#E7F3FF" : "#F0F2F5", color: lang === l.code ? "#1877F2" : "#050505", fontSize: "12px", fontWeight: lang === l.code ? 700 : 500, cursor: "pointer" }}>{l.flag} {l.label}</button>))}</div></div>
<button
            type="button"
            onClick={onLogout}
            style={{ width: '100%', marginTop: '10px', padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#E4E6EB', color: '#050505', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
          >
            <LogOut size={18} /> {t("logout")}
          </button>
        </div>
      </div>
      {walletOpen && (<div style={{ position: "fixed", inset: 0, zIndex: 10000 }}><CreatorWalletModal currentUser={profile} onClose={() => setWalletOpen(false)} /></div>)}
      {blueTickOpen && (<div style={{ position: "fixed", inset: 0, zIndex: 10000 }}><BlueTickModal currentUser={profile} onClose={() => setBlueTickOpen(false)} /></div>)}
      {boostPickerOpen && (<div style={{ position: "fixed", inset: 0, zIndex: 9999, backgroundColor: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: "12px" }}><div style={{ backgroundColor: "#FFF", borderRadius: "14px", width: "100%", maxWidth: "460px", maxHeight: "82vh", display: "flex", flexDirection: "column", overflow: "hidden" }}><div style={{ padding: "14px 16px", borderBottom: "1px solid #E4E6EB", display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ fontSize: "17px", fontWeight: 800 }}>Choose Post to Boost</span><button type="button" onClick={() => setBoostPickerOpen(false)} style={{ width: "32px", height: "32px", borderRadius: "50%", border: "none", backgroundColor: "#E4E6EB", cursor: "pointer" }}><X size={18} /></button></div><div style={{ padding: "12px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px" }}><button type="button" onClick={() => { setBoostPickerOpen(false); setBoostTarget({ targetType: "profile", targetId: profile?.id }); }} style={{ padding: "12px", borderRadius: "10px", border: "1px solid #1877F2", backgroundColor: "#E7F3FF", textAlign: "left", cursor: "pointer", fontWeight: 700, color: "#1877F2" }}>Promote Your Profile</button>{userPosts.map((p) => (<div key={p.id} style={{ border: "1px solid #E4E6EB", borderRadius: "10px", padding: "10px", display: "flex", alignItems: "center", gap: "10px" }}>{(p.image_url || p.video_url) && <img src={p.image_url || p.video_url} alt="" style={{ width: "48px", height: "48px", borderRadius: "8px", objectFit: "cover" }} />}<div style={{ flex: 1, minWidth: 0, fontSize: "13px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.content || "Photo / Video Post"}</div><button type="button" onClick={() => { setBoostPickerOpen(false); setBoostTarget({ targetType: "post", targetId: p.id }); }} style={{ backgroundColor: "#1877F2", color: "#FFF", border: "none", borderRadius: "8px", padding: "7px 12px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>Boost</button></div>))}</div></div></div>)}
      {boostTarget && (<div style={{ position: "fixed", inset: 0, zIndex: 10000 }}><BoostModal targetType={boostTarget.targetType} targetId={boostTarget.targetId} currentUserId={profile?.id} onClose={() => setBoostTarget(null)} /></div>)}
    </div>
  );
}