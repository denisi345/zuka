import { uploadToR2 } from "../../lib/r2Upload";
import ProfileTimeline from "./ProfileTimeline";
import React, { useState, useRef, useEffect } from 'react';
import { Camera, Edit3, MessageCircle, ArrowLeft, Check, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import ZukaBadge from './ZukaBadge';

export default function Profile({ currentUser, targetProfile, onBack, onOpenMessenger, onProfileUpdated }) {
  const targetId = typeof targetProfile === "string" ? targetProfile : (targetProfile?.id || null);
  const isOwn = !targetId || String(targetId) === String(currentUser?.id);
  const initialData = isOwn ? (currentUser || {}) : (typeof targetProfile === 'object' && targetProfile ? targetProfile : { id: targetId });

  const [profile, setProfile] = useState(initialData);
  const [editing, setEditing] = useState(false);
  const [profMenuOpen, setProfMenuOpen] = useState(false);
  const [viewAsPublic, setViewAsPublic] = useState(false);
  const [profMode, setProfMode] = useState(() => profile?.professional_mode !== false);
  React.useEffect(() => { if (profile && typeof profile.professional_mode === "boolean") setProfMode(profile.professional_mode); }, [profile?.professional_mode]);
  const [profNotice, setProfNotice] = useState('');
  const [dashOpen, setDashOpen] = useState(false);
  const [profileNote, setProfileNote] = useState(() => { try { return localStorage.getItem('zuka_prof_note_' + (profile?.id || '')) || ''; } catch { return ''; } });
  const [followStats, setFollowStats] = useState({ followers: 0, following: 0 });
  React.useEffect(() => { if (!profile?.id) return; Promise.all([supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', profile.id), supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', profile.id)]).then(([a, b]) => setFollowStats({ followers: a.count || 0, following: b.count || 0 })); }, [profile?.id]);
  const [fullName, setFullName] = useState(initialData.full_name || initialData.username || '');
  const parseBio=(b)=>{try{const j=JSON.parse(b);if(j&&typeof j==="object")return j;}catch{}return{text:b||""};};
  const [bio, setBio] = useState(parseBio(initialData.bio).text||"");
  const [det, setDet] = useState(()=>parseBio(initialData.bio));
  const [avatarUrl, setAvatarUrl] = useState(initialData.avatar_url || '');
  const [coverUrl, setCoverUrl] = useState(initialData.cover_url || '');
  const [saving, setSaving] = useState(false);
  const [viewMedia, setViewMedia] = useState(null);
  const storyInputRef = useRef(null);
  const [draftStory, setDraftStory] = useState(null);
  const [draftStoryText, setDraftStoryText] = useState("");
  const [sharingStory, setSharingStory] = useState(false);
  const [isOnline, setIsOnline] = useState(() => Boolean(isOwn || window.__zukaOnlineIds?.has(String(targetId || profile?.id || ''))));
  useEffect(() => {
    const check = () => {
      const uid = String(profile?.id || targetId || '');
      setIsOnline(Boolean(isOwn || (uid && window.__zukaOnlineIds?.has(uid))));
    };
    check();
    window.addEventListener('zuka-presence', check);
    return () => window.removeEventListener('zuka-presence', check);
  }, [isOwn, profile?.id, targetId]);
  const [friendSent, setFriendSent] = useState(false);

  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);
  useEffect(() => {
    const fetchId = isOwn ? currentUser?.id : targetId;
    if (!fetchId) return;
    if (!isOwn) { setProfile(initialData); setFullName(initialData.full_name || ''); setAvatarUrl(initialData.avatar_url || ''); const p=parseBio(initialData.bio);setBio(p.text||"");setDet(p); }
    supabase.from("profiles").select("*").eq("id", fetchId).maybeSingle().then(({ data }) => {
      if (data) {
        setProfile(data);
        setFullName(data.full_name || data.username || "");
        const p=parseBio(data.bio);setBio(p.text||"");setDet(p);
        setAvatarUrl(data.avatar_url || "");
        setCoverUrl(data.cover_url || "");
      }
    });
  }, [isOwn, currentUser?.id, targetId]);

  useEffect(() => {
    if (!onBack) return;
    window.history.pushState({ zukaProfile: true }, "");
    const onPop = () => onBack();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [onBack]);

  async function uploadImageFile(file, folder) {
    if (!file) return '';
    let finalUrl = URL.createObjectURL(file);
    const clean = (file.name || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '');
    const path = `${folder}/${Date.now()}_${clean}`;
    for (const bucket of ['media', 'avatars', 'posts', 'public']) {
      let r2Url = ""; try { r2Url = await uploadToR2(file, "avatars"); } catch (_) {}
        const { error: upErr } = r2Url ? { error: null } : await supabase.storage.from(bucket).upload(path, file);
      if (!upErr) {
        const pub = r2Url ? { publicUrl: r2Url } : supabase.storage.from(bucket).getPublicUrl(path).data;
        if (pub?.publicUrl) { finalUrl = pub.publicUrl; break; }
      }
    }
    return finalUrl;
  }

  async function handlePickMedia(e, type) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    const url = await uploadImageFile(file, type === 'avatar' ? 'avatars' : 'covers');
    const field = type === 'avatar' ? 'avatar_url' : 'cover_url';
    if (type === 'avatar') setAvatarUrl(url); else setCoverUrl(url);
    const updated = { ...profile, [field]: url };
    setProfile(updated);
    if (onProfileUpdated) onProfileUpdated(updated);
    if (profile?.id) {
      try { await supabase.from('profiles').update({ [field]: url }).eq('id', profile?.id); } catch (_) {}
    }
    setSaving(false);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    const updated = { ...profile, full_name: fullName.trim() || profile?.full_name, bio: JSON.stringify({text:bio.trim(),loc:det.loc||"",work:det.work||"",edu:det.edu||"",rel:det.rel||"",link:det.link||""}), avatar_url: avatarUrl, cover_url: coverUrl };
    setProfile(updated);
    if (onProfileUpdated) onProfileUpdated(updated);
    if (profile?.id) {
      try {
        await supabase.from('profiles').update({ full_name: updated.full_name, bio: updated.bio, avatar_url: updated.avatar_url, cover_url: updated.cover_url }).eq('id', profile?.id);
      } catch (_) {}
    }
    setSaving(false);
    setEditing(false);
  }

  async function handleAddFriend() {
    setFriendSent(true);
    if (currentUser?.id && profile?.id) {
      try { await supabase.from('friend_requests').insert({ sender_id: currentUser.id, receiver_id: profile?.id, status: 'pending' }); } catch (_) {}
    }
  }
  const displayName = profile?.full_name || profile?.username || 'ZUKA Member';

  const handlePickStoryFile = (e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => setDraftStory({ url: r.result, type: f.type.startsWith("video") ? "video" : "image", file: f }); r.readAsDataURL(f); };
  return (
    <div style={{ backgroundColor: '#F0F2F5', minHeight: 'calc(100vh - 98px)', paddingBottom: '48px' }}>
      <div style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid #E4E6EB' }}>
        {isOwn && profMode && !viewAsPublic && (
          <div style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E4E6EB' }}>
            <div style={{ width: '64px' }} />
            <strong style={{ fontSize: '17px', color: '#050505' }}>{displayName}</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button type="button" onClick={() => setEditing(!editing)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#050505' }}><Edit3 size={19} /></button>
              <button type="button" onClick={() => setProfMenuOpen(true)} style={{ background: 'none', border: 'none', fontWeight: 900, fontSize: '18px', cursor: 'pointer', color: '#050505' }}>•••</button>
            </div>
          </div>
        )}
        {!isOwn && (
          <div style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid #E4E6EB' }}>
            <button type="button" onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700, fontSize: '15px', color: '#050505' }}>
              <ArrowLeft size={20} /> Back
            </button>
          </div>
        )}

        <div onClick={() => { if (coverUrl) setViewMedia({ url: coverUrl, label: 'Cover photo' }); }} style={{ position: 'relative', height: '170px', cursor: coverUrl ? 'pointer' : 'default', background: coverUrl ? `url(${coverUrl}) center/cover no-repeat` : 'linear-gradient(135deg, #1877F2 0%, #42B72A 100%)' }}>
          {isOwn && (
            <>
              <input ref={coverInputRef} type="file" accept="image/*" onChange={(e) => handlePickMedia(e, 'cover')} style={{ display: 'none' }} />
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); coverInputRef.current?.click(); }}
                style={{ position: 'absolute', bottom: '10px', right: '12px', zIndex: 10, backgroundColor: '#FFFFFF', color: '#050505', border: 'none', borderRadius: '8px', padding: '7px 12px', fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', boxShadow: '0 2px 8px rgba(0,0,0,0.25)', cursor: 'pointer' }}
              >
                <Camera size={16} /> Edit cover
              </button>
            </>
          )}
        </div>

        <div style={{ padding: '0 16px 16px', position: 'relative' }}>
          <div style={{ position: 'relative', width: '112px', height: '112px', margin: profMode ? '-56px auto 0' : '-52px 0 0', zIndex: 12 }}>
            {isOwn && profMode && !viewAsPublic && (
              <button type="button" onClick={() => { const t = window.prompt('Share a short note (24h):', profileNote); if (t !== null) { setProfileNote(t.trim()); try { localStorage.setItem('zuka_prof_note_' + (profile?.id || ''), t.trim()); } catch {} } }} style={{ position: 'absolute', top: '-26px', left: '50%', transform: 'translateX(-50%)', zIndex: 16, backgroundColor: '#FFFFFF', color: '#65676B', border: '1px solid #E4E6EB', borderRadius: '14px', padding: '4px 10px', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,0.12)', cursor: 'pointer' }}>
                {profileNote || 'Share a note..'}
              </button>
            )}
            <div onClick={() => { if (avatarUrl) setViewMedia({ url: avatarUrl, label: 'Profile picture' }); }} style={{ width: '104px', height: '104px', borderRadius: '50%', border: '4px solid #FFFFFF', backgroundColor: '#1877F2', color: '#FFFFFF', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '38px', fontWeight: 800, cursor: avatarUrl ? 'pointer' : 'default' }}>
              {avatarUrl ? <img src={avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : displayName.charAt(0).toUpperCase()}
            </div>
            {isOwn && (
              <>
                <input ref={avatarInputRef} type="file" accept="image/*" onChange={(e) => handlePickMedia(e, 'avatar')} style={{ display: 'none' }} />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  aria-label="Upload profile photo"
                  style={{ position: 'absolute', bottom: '2px', right: '2px', zIndex: 15, width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#E4E6EB', color: '#050505', border: '2px solid #FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                >
                  <Camera size={16} />
                </button>
              </>
            )}
          </div>

          <h1 style={{ margin: '10px 0 2px', fontSize: '22px', fontWeight: 800, color: '#050505', display: 'flex', alignItems: 'center', justifyContent: profMode ? 'center' : 'flex-start' }}>
            <span>{displayName}</span>
            <ZukaBadge userId={profile?.id} verified={profile?.is_verified} size={20} />
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: profMode ? 'center' : 'flex-start', gap: '8px', fontSize: '14px', fontWeight: 600, color: '#65676B', marginBottom: '6px' }}><span>{profMode ? followStats.followers + ' followers • ' + followStats.following + ' following • ' + (typeof userPosts !== 'undefined' ? userPosts.length : 0) + ' posts' : '0 Friends'}</span>{isOnline && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700, color: '#31A24C' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#31A24C' }} />Active now</span>}</div>
          {(()=>{const p=parseBio(profile?.bio);return(<div style={{margin:"0 0 12px",fontSize:"14px",color:"#050505",display:"flex",flexDirection:"column",alignItems:profMode?"center":"flex-start",textAlign:profMode?"center":"left",gap:"4px"}}>{p.text&&<p style={{margin:"0 0 4px",fontSize:"15px"}}>{p.text}</p>}{p.loc&&<div>📍 {p.loc}</div>}{p.work&&<div>💼 {p.work}</div>}{p.edu&&<div>🎓 {p.edu}</div>}{p.rel&&<div>❤️ {p.rel}</div>}{p.link&&<a href={p.link.startsWith("http")?p.link:"https://"+p.link} target="_blank" rel="noreferrer" style={{color:"#1877F2",fontWeight:600,textDecoration:"none"}}>🔗 {p.link}</a>}</div>);})()}

          <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
            {(isOwn && !viewAsPublic) ? (
              <>
                <button type="button" onClick={() => setEditing(!editing)} style={{ flex: 1, backgroundColor: '#1877F2', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer' }}>
                  <Edit3 size={16} /> {editing ? 'Cancel Edit' : 'Edit Profile'}
                </button>
                <button type="button" onClick={() => storyInputRef.current?.click()} style={{ flex: 1, backgroundColor: "#1877F2", color: "#FFFFFF", border: "none", borderRadius: "8px", padding: "10px", fontWeight: 700, fontSize: "14px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", cursor: "pointer" }}>+ Add to story</button>
              {profMode && <button type="button" onClick={() => setDashOpen(true)} style={{ backgroundColor: '#E7F3FF', color: '#1877F2', border: 'none', borderRadius: '8px', padding: '10px 12px', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>📊 Dashboard</button>}
              <button type="button" onClick={() => setProfMenuOpen(true)} style={{ backgroundColor: '#E4E6EB', color: '#050505', border: 'none', borderRadius: '8px', padding: '10px 12px', fontWeight: 800, fontSize: '15px', cursor: 'pointer' }}>•••</button>
              </>
            ) : (
              <>
                <button type="button" onClick={handleAddFriend} disabled={friendSent} style={{ flex: 1, backgroundColor: friendSent ? '#E4E6EB' : '#1877F2', color: friendSent ? '#050505' : '#FFFFFF', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer' }}>
                  <UserPlus size={16} /> {friendSent ? 'Request Sent' : 'Add Friend'}
                </button>
                <button type="button" onClick={() => onOpenMessenger && onOpenMessenger(profile)} style={{ flex: 1, backgroundColor: '#E4E6EB', color: '#050505', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer' }}>
                  <MessageCircle size={16} /> Message
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {viewAsPublic && (
        <div style={{ margin: '8px 10px 0', backgroundColor: '#E7F3FF', color: '#1877F2', padding: '8px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>👁️ Viewing profile as Public</span>
          <button type="button" onClick={() => setViewAsPublic(false)} style={{ border: 'none', background: '#1877F2', color: '#fff', borderRadius: '6px', padding: '4px 10px', fontWeight: 700, cursor: 'pointer' }}>Exit View As</button>
        </div>
      )}
      {profNotice && (
        <div style={{ margin: '8px 10px 0', backgroundColor: '#F0F2F5', color: '#050505', padding: '8px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{profNotice}</span>
          <button type="button" onClick={() => setProfNotice('')} style={{ border: 'none', background: 'none', fontWeight: 700, cursor: 'pointer' }}>✕</button>
        </div>
      )}
      {profMenuOpen && (
        <div onClick={() => setProfMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: '680px', borderTopLeftRadius: '16px', borderTopRightRadius: '16px', padding: '12px 14px 24px', maxHeight: '80vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ width: '36px', height: '4px', backgroundColor: '#CED0D4', borderRadius: '4px', margin: '0 auto 8px' }} />
            {[
              { icon: '📢', label: 'Advertise', fn: () => setProfNotice('Open any post and tap Boost Post to advertise on ZUKA.') },
              { icon: '🛡️', label: 'Profile status', fn: () => setProfNotice('Account status: Good standing • ' + (profile?.is_verified ? 'Verified Blue Tick Active' : 'Standard Account')) },
              { icon: '📦', label: 'Archive', fn: () => setProfNotice('Story & Post Archive: All your past updates are safely stored.') },
              { icon: '☰', label: 'Activity log', fn: () => setProfNotice('Activity Log: ' + (typeof userPosts !== 'undefined' ? userPosts.length : 0) + ' total posts on your timeline.') },
              { icon: '🏷️', label: 'Review posts and tags', fn: () => setProfNotice('No pending tags to review.') },
              { icon: '💖', label: 'Add highlights', fn: () => storyInputRef.current?.click() },
              { icon: '👁️', label: 'View as', fn: () => setViewAsPublic(true) },
              { icon: '🔍', label: 'Search', fn: () => setProfNotice('Use the top Search icon (🔍) to search posts and people.') },
              { icon: '💼', label: profMode ? 'Turn off professional mode' : 'Turn on professional mode', fn: async () => { const next = !profMode; setProfMode(next); setProfNotice(next ? 'Professional mode enabled (Digital creator).' : 'Professional mode turned off.'); if (profile?.id) await supabase.from('profiles').update({ professional_mode: next }).eq('id', profile.id); } },
              { icon: '➕', label: 'Invite people to connect', fn: () => { try { navigator.clipboard?.writeText(window.location.origin); } catch {} setProfNotice('ZUKA invite link copied! Share on WhatsApp.'); } },
              { icon: '🔗', label: 'Copy link to profile', fn: () => { try { navigator.clipboard?.writeText(window.location.href); } catch {} setProfNotice('Profile link copied to clipboard!'); } }
            ].map((it) => (
              <button key={it.label} type="button" onClick={() => { setProfMenuOpen(false); it.fn(); }} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '11px 10px', borderRadius: '10px', border: 'none', backgroundColor: 'transparent', fontSize: '15px', fontWeight: 600, color: '#050505', textAlign: 'left', cursor: 'pointer' }}>
                <span style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#F0F2F5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px' }}>{it.icon}</span>
                <span>{it.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {dashOpen && (
        <div onClick={() => setDashOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: '400px', borderRadius: '14px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}><strong style={{ fontSize: '17px' }}>📊 Professional Dashboard</strong><button type="button" onClick={() => setDashOpen(false)} style={{ border: 'none', background: 'none', fontWeight: 700, fontSize: '16px', cursor: 'pointer' }}>✕</button></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center', marginBottom: '12px' }}>
              <div style={{ backgroundColor: '#F0F2F5', padding: '10px', borderRadius: '8px' }}><div style={{ fontWeight: 800, fontSize: '16px' }}>{followStats.followers}</div><div style={{ fontSize: '11px', color: '#65676B' }}>Followers</div></div>
              <div style={{ backgroundColor: '#F0F2F5', padding: '10px', borderRadius: '8px' }}><div style={{ fontWeight: 800, fontSize: '16px' }}>{typeof userPosts !== 'undefined' ? userPosts.length : 0}</div><div style={{ fontSize: '11px', color: '#65676B' }}>Posts</div></div>
              <div style={{ backgroundColor: '#F0F2F5', padding: '10px', borderRadius: '8px' }}><div style={{ fontWeight: 800, fontSize: '16px' }}>{(followStats.followers * 12) + ((typeof userPosts !== 'undefined' ? userPosts.length : 0) * 45)}</div><div style={{ fontSize: '11px', color: '#65676B' }}>Post Reach</div></div>
            </div>
            <div style={{ fontSize: '13px', color: '#65676B' }}>Creator Status: <strong style={{ color: '#31A24C' }}>Active • Monetization & Gifts Enabled</strong></div>
          </div>
        </div>
      )}

      {isOwn && editing && (
        <form onSubmit={handleSave} style={{ backgroundColor: '#FFFFFF', margin: '10px', borderRadius: '10px', padding: '14px', border: '1px solid #E4E6EB', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontWeight: 800, fontSize: '16px' }}>Edit Profile Details</div>
          <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '15px' }} />
          <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Bio" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '15px' }} />{[["loc","Location (e.g. Mwanza / Dar es Salaam)"],["work","Work (e.g. Comedian / Creator)"],["edu","Education (e.g. University)"],["rel","Relationship (e.g. Single / Married)"],["link","Social / Website Link (YouTube, IG...)"]].map(([k,ph])=><input key={k} type="text" value={det[k]||""} onChange={e=>setDet(p=>({...p,[k]:e.target.value}))} placeholder={ph} style={{padding:"10px",borderRadius:"8px",border:"1px solid #CED0D4",fontSize:"14px"}}/>)}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={() => avatarInputRef.current?.click()} style={{ flex: 1, padding: '9px', borderRadius: '8px', border: '1px solid #1877F2', backgroundColor: '#E7F3FF', color: '#1877F2', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>
              Choose Profile Photo
            </button>
            <button type="button" onClick={() => coverInputRef.current?.click()} style={{ flex: 1, padding: '9px', borderRadius: '8px', border: '1px solid #1877F2', backgroundColor: '#E7F3FF', color: '#1877F2', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>
              Choose Cover Photo
            </button>
          </div>
          <button type="submit" disabled={saving} style={{ backgroundColor: '#1877F2', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer' }}>
            <Check size={18} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}
      <ProfileTimeline profile={profile} isOwnProfile={isOwn} />
      
      <input ref={storyInputRef} type="file" accept="image/*,video/*" onChange={handlePickStoryFile} style={{ display: 'none' }} />
      {draftStory && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 10000, backgroundColor: '#000', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px' }}>
            <button type="button" onClick={() => !sharingStory && setDraftStory(null)} style={{ width: '38px', height: '38px', borderRadius: '50%', border: 'none', backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFF', fontSize: '20px', cursor: 'pointer' }}>✕</button>
            <span style={{ color: '#FFF', fontWeight: 700, fontSize: '16px' }}>Create story</span>
            <div style={{ width: '38px' }} />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {draftStory.isVideo ? <video src={draftStory.previewUrl} autoPlay loop muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={draftStory.previewUrl} alt="Story Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          </div>
          <div style={{ padding: '12px 16px 24px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input type="text" value={draftStoryText} onChange={(e) => setDraftStoryText(e.target.value)} placeholder="Add a caption to your story..." style={{ width: '100%', padding: '10px 14px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.35)', backgroundColor: 'rgba(0,0,0,0.55)', color: '#FFF', fontSize: '14px' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => !sharingStory && setDraftStory(null)} style={{ padding: '10px 18px', borderRadius: '8px', border: 'none', backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFF', fontWeight: 700 }}>Discard</button>
              <button type="button" onClick={publishProfileStory} disabled={sharingStory} style={{ padding: '10px 22px', borderRadius: '8px', border: 'none', backgroundColor: '#1877F2', color: '#FFF', fontWeight: 700 }}>{sharingStory ? 'Sharing...' : 'Share to Story'}</button>
            </div>
          </div>
        </div>
      )}

      {viewMedia && (
        <div onClick={() => setViewMedia(null)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.96)', zIndex: 150, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '14px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#FFFFFF' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '4px' }}><span>{displayName}</span><ZukaBadge userId={profile?.id} verified={profile?.is_verified} size={14} /></div>
              <span style={{ fontSize: '12px', color: '#B0B3B8' }}>· {viewMedia.label}</span>
            </div>
            <button type="button" onClick={() => setViewMedia(null)} style={{ border: 'none', backgroundColor: 'rgba(255,255,255,0.18)', color: '#FFFFFF', borderRadius: '50%', width: '34px', height: '34px', fontSize: '16px', fontWeight: 700, cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <img src={viewMedia.url} alt={viewMedia.label} style={{ maxWidth: '100%', maxHeight: '82vh', objectFit: 'contain', borderRadius: '6px' }} />
          </div>
          <div style={{ textAlign: 'center', color: '#B0B3B8', fontSize: '12px' }}>Tap anywhere outside photo to close</div>
        </div>
      )}
    </div>
  );
}
