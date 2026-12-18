import { isGateOpen } from "../../lib/gatekeeper";
import { safePercent } from "../../utils/guards";
import { ZukaErrorBoundary } from "./ZukaErrorBoundary";
import ZukaVoicePlayer from "./ZukaVoicePlayer";
import { uploadToR2 } from "../../lib/r2Upload";
import { Square, Mic } from "lucide-react";
import { useEffect, useRef } from "react";
import CreatorGiftModal from "./CreatorGiftModal";
import BoostModal from "./BoostModal";
import PostAudioSheet from "./PostAudioSheet";
import React, { useState } from 'react';
import { ThumbsUp, MessageCircle, Share2, Trash2, Send, MoreHorizontal, X, Bookmark, Link2, Edit3, Pin, EyeOff, AlertCircle, UserMinus, Volume2, VolumeX } from "lucide-react";
import { supabase } from '@/integrations/supabase/client';
import ZukaBadge from './ZukaBadge';
import PhotoViewer from './PhotoViewer';
import { sendZukaNotification } from './notifyHelper';
import { formatTimeAgo } from './timeAgo';
import { toggleSavePost } from './savedHelper';

const VerifiedBadge = ({ size = 14 }) => (<svg width={size + 2} height={size + 2} viewBox="0 0 24 24" fill="#1877F2" style={{ display: "inline-block", verticalAlign: "middle", flexShrink: 0 }}><path d="M12 2L14.8 4.2L18.4 3.8L19.6 7.2L22.6 9.2L21.8 12.7L23.2 16L20.4 18.3L19.8 21.8L16.2 21.8L13.7 24L12 22.8L10.3 24L7.8 21.8L4.2 21.8L3.6 18.3L0.8 16L2.2 12.7L1.4 9.2L4.4 7.2L5.6 3.8L9.2 4.2L12 2Z"/><path d="M9.5 12.3L11.2 14L15 10.2" stroke="#FFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>);

function Post({ post, currentUserId, onOpenUserProfile, onDeletePost, userProfile }) {
  const currentUser = (typeof userProfile !== "undefined" && userProfile) ? userProfile : (typeof currentUserId !== "undefined" && currentUserId ? { id: currentUserId } : null);
  const openProf = (target, name, av) => { const fn = onOpenUserProfile || (typeof window !== "undefined" && window.__ZUKA_OPEN_PROFILE__); if (fn) fn(target, name, av); };
  const postAuthorId = post.user_id || post.author_id || null;
  const [isFeatured, setIsFeatured] = useState(Boolean(post.is_pinned));
  const isCeoViewer = Boolean(userProfile?.is_admin || String(userProfile?.username || '').toLowerCase().startsWith('ceo'));
  const storageKey = `zuka_liked_${post.id}`;
  const [liked, setLiked] = useState(() => localStorage.getItem(storageKey) === '1');
  const [likesCount, setLikesCount] = useState(Number(post.likes_count || 0)); const [commentsCount, setCommentsCount] = useState(Number(post.comments_count || 0)); const [sharesCount, setSharesCount] = useState(Number(post.shares_count || 0)); const [commentLikes, setCommentLikes] = useState({}); const [replyTarget, setReplyTarget] = useState(null); const [commentReplies, setCommentReplies] = useState({}); React.useEffect(() => { if (!post?.id || String(post.id).startsWith('live-') || String(post.id).startsWith('demo-')) return; Promise.all([supabase.from('post_likes').select('user_id').in('post_id', Array.from(new Set([String(post.id), String(post.id).replace(/^post-/, '')]))), supabase.from('comments').select('id', { count: 'exact', head: true }).eq('post_id', post.id)]).then(([lk, cm]) => { if (Array.isArray(lk.data)) { setLikesCount((v) => Math.max(v, lk.data.length)); if (currentUserId && lk.data.some((x) => String(x.user_id) === String(currentUserId))) setLiked(true); } if (typeof cm.count === 'number') setCommentsCount((v) => Math.max(v, cm.count)); }).catch(() => {}); }, [post?.id, currentUserId]);
  const [giftsCount, setGiftsCount] = React.useState(0);
  const [fData, setFData] = React.useState(null); React.useEffect(() => { const m = String(post?.content || "").match(/\?foundation=([a-zA-Z0-9-]+)/); if (m) supabase.from("zuka_foundations").select("id,raised_amount,goal_amount").eq("id", m[1]).single().then(({ data }) => { if (data) setFData(data); }).catch(() => {}); }, [post?.content]);
  const [hideGifts, setHideGifts] = React.useState(Boolean(post?.profiles?.hide_gift_counts));
  const [giftOpen, setGiftOpen] = React.useState(false);
  const [boostOpen, setBoostOpen] = React.useState(false);
  React.useEffect(() => { if (!post?.id) return; supabase.from("creator_tips").select("id", { count: "exact", head: true }).eq("post_id", String(post.id)).eq("payment_status", "paid").then(({ count }) => { if (typeof count === "number") setGiftsCount(count); }); if (post?.user_id) supabase.from("profiles").select("hide_gift_counts").eq("id", post.user_id).maybeSingle().then(({ data }) => { if (data) setHideGifts(Boolean(data.hide_gift_counts)); }); }, [post?.id, post?.user_id]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState(() => { try { return JSON.parse(localStorage.getItem(`zuka_post_cmts_${post.id}`) || "[]"); } catch { return []; } });
  const [commentText, setCommentText] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [followed, setFollowed] = useState(true);
  const [fCount, setFCount] = useState(Number(post?.profiles?.followers_count || post?.followers_count || 0));
  useEffect(() => { if (!post?.user_id) return; supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", post.user_id).then(({ count }) => { if (typeof count === "number") setFCount((v) => Math.max(v, count)); }).catch(() => {}); }, [post?.user_id]);
  useEffect(() => { if (!currentUserId || !post?.user_id || String(currentUserId) === String(post.user_id)) return; const q = post.group_id ? supabase.from("group_members").select("id").eq("group_id", post.group_id).eq("user_id", currentUserId).maybeSingle() : supabase.from("follows").select("id").eq("follower_id", currentUserId).eq("following_id", post.user_id).maybeSingle(); q.then(({ data }) => setFollowed(Boolean(data))).catch(() => setFollowed(false)); }, [currentUserId, post?.user_id, post?.group_id]);
  const [photoOpen, setPhotoOpen] = useState(false);
  useEffect(() => { if (!photoOpen) return; window.history.pushState({ zukaPostPhoto: true }, ""); const onPop = () => setPhotoOpen(false); window.addEventListener("popstate", onPop); return () => window.removeEventListener("popstate", onPop); }, [photoOpen]);
  const [editingPost, setEditingPost] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [textExpanded, setTextExpanded] = useState(false);
  const [contentText, setContentText] = useState(post.content || '');
  const [pinned, setPinned] = useState(false);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);
  const [likersList, setLikersList] = useState([]);
  const [loadingLikers, setLoadingLikers] = useState(false);
      const [authorOnline, setAuthorOnline] = useState(false);
  React.useEffect(() => { if (!post?.user_id) return; if (currentUserId && String(post.user_id) === String(currentUserId)) { setAuthorOnline(true); return; } let live = true; supabase.from("profiles").select("last_seen,show_active_status").eq("id", post.user_id).maybeSingle().then(({ data }) => { if (!live || !data) return; const diff = data.last_seen ? (Date.now() - new Date(data.last_seen).getTime()) : 999999; setAuthorOnline(data.show_active_status !== false && diff < 120000); }).catch(() => {}); return () => { live = false; }; }, [post?.user_id, currentUserId]);
  const isVideo = post.media_type === 'video' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(post.image_url || '');
  const [videoFullOpen, setVideoFullOpen] = useState(false);
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoPortrait, setVideoPortrait] = useState(true);
  const [videoTimeStr, setVideoTimeStr] = useState("");
  const [videoProg, setVideoProg] = useState(0);
  const [viewsCount, setViewsCount] = useState(() => Number(post.views_count || 0));
  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewersList, setViewersList] = useState([]);
  const viewLoggedRef = React.useRef(false);
  const [fullPaused, setFullPaused] = useState(false);
  const [replyingToComment, setReplyingToComment] = useState(null);
  const [likedCommentIds, setLikedCommentIds] = useState({});
  const commentInputRef = React.useRef(null);
  const [recording, setRecording] = useState(false);
  const [pendingVoiceAudio, setPendingVoiceAudio] = useState(null);
  const clearPendingVoiceAudio = () => { if (pendingVoiceAudio?.url) { try { URL.revokeObjectURL(pendingVoiceAudio.url); } catch (_) {} } setPendingVoiceAudio(null); };
  const recRef = React.useRef(null);
  const toggleVoiceComment = async () => { document.querySelectorAll("video").forEach(v => v.pause());
    if (recording && recRef.current) { recRef.current.stop(); setRecording(false); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream); const chunks = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); const mime = mr.mimeType || "audio/webm"; const blob = new Blob(chunks, { type: mime }); if (blob.size > 0) setPendingVoiceAudio({ blob, url: URL.createObjectURL(blob), mime }); };
      recRef.current = mr; mr.start(); setRecording(true);
    } catch (_) {}
  };
  const feedVidRef = React.useRef(null);
  const fullVidRef = React.useRef(null);
  React.useEffect(() => { const el = feedVidRef.current; if (!el || !isVideo) return; const obs = new IntersectionObserver(([ent]) => { if (ent.isIntersecting && !videoFullOpen) { el.play().catch(() => {}); } else { el.pause(); } }, { threshold: 0.55 }); obs.observe(el); return () => obs.disconnect(); }, [isVideo, videoFullOpen]);
    function fmtVidSec(sec) { const m = Math.floor((sec || 0) / 60); const r = Math.floor((sec || 0) % 60); return m + ":" + (r < 10 ? "0" : "") + r; }
  const audioRef = React.useRef(null);
  const audioMatch = String(contentText || "").match(/\[zuka_audio:([^|\]]+)\|([^\]]+)\]/);
  const parsedAudio = audioMatch ? { title: audioMatch.at(1), url: audioMatch.at(2) } : null;
  const cleanText = String(contentText || "").replace(/\n?\[zuka_(?:audio|group|page):[^\]]+\]/g, "").trim();

  const photoMediaRef = React.useRef(null); React.useEffect(() => { const el = photoMediaRef.current; if (!el || !parsedAudio) return; const obs = new IntersectionObserver(([ent]) => { if (ent.isIntersecting && audioRef.current && !window.__ZUKA_FEED_MUTED__) { const tryPlay = () => { if (!audioRef.current) return; audioRef.current.play().then(() => { window.__ZUKA_FEED_UNMUTED__ = true; setAudioPlaying(true); }).catch(() => { const unlock = () => { if (audioRef.current) { audioRef.current.play().then(() => { window.__ZUKA_FEED_UNMUTED__ = true; setAudioPlaying(true); }).catch(() => {}); } window.removeEventListener("pointerdown", unlock); }; window.addEventListener("pointerdown", unlock, { once: true }); }); }; tryPlay(); } else if (!ent.isIntersecting && audioRef.current) { audioRef.current.pause(); setAudioPlaying(false); } }, { threshold: 0.45 }); obs.observe(el); return () => { obs.disconnect(); if (audioRef.current) audioRef.current.pause(); }; }, [parsedAudio]); const isLiveOrDemo = String(post.id).startsWith('live-') || String(post.id).startsWith('funny-') || String(post.id).startsWith('temp-');
  const authorName = post.author_name || 'ZUKA Member';
  const isOwner = currentUserId && String(post.user_id) === String(currentUserId);

  async function handleOpenViewers() { setViewersOpen(true); const { data: rows } = await supabase.from('video_views').select('viewer_id').eq('target_type', 'post').eq('target_id', String(post.id)).limit(60); const ids = [...new Set((rows || []).map((r) => r.viewer_id).filter(Boolean))]; if (!ids.length) { setViewersList([]); return; } const { data: profs } = await supabase.from('profiles').select('id, full_name, username, avatar_url, is_verified, verified').in('id', ids); setViewersList(profs || []); }
  function showToast(msg) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2400);
  }

  async function handleOpenLikers() {
    setLikesOpen(true);
    setLoadingLikers(true);
    try {
      const [{ data: lk }, { data: profs }] = await Promise.all([
        supabase.from('post_likes').select('user_id').in('post_id', Array.from(new Set([String(post.id), String(post.id).replace(/^post-/, '')]))),
        supabase.from('profiles').select('id, full_name, username, avatar_url, is_verified')
      ]);
      const pMap = {}; if (Array.isArray(profs)) profs.forEach((p) => { pMap[String(p.id)] = p; });
      const ids = new Set(Array.isArray(lk) ? lk.map((r) => String(r.user_id)) : []);
      if (liked && currentUserId) ids.add(String(currentUserId));
      const rows = Array.from(ids).map((uid) => pMap[uid] || { id: uid, full_name: 'ZUKA Member', is_verified: false });
      setLikersList(rows);
    } catch (_) { setLikersList([]); }
    setLoadingLikers(false);
  }
  async function handleLike() {
    const nextLiked = !liked;
    setLiked(nextLiked);
    if (nextLiked) localStorage.setItem(storageKey, '1');
    else localStorage.removeItem(storageKey);
    const nextCount = Math.max(0, likesCount + (nextLiked ? 1 : -1));
    setLikesCount(nextCount);
    if (!isLiveOrDemo) {
      try { supabase.from('posts').update({ likes_count: nextCount }).eq('id', post.id); } catch (_) {}
      if (currentUserId) {
        try {
          if (nextLiked) { await supabase.from('post_likes').upsert({ post_id: post.id, user_id: currentUserId }, { onConflict: 'post_id,user_id' }); }
          else { await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', currentUserId); }
        } catch (_) {}
      }
      if (nextLiked) sendZukaNotification({ receiverId: post.user_id, senderId: currentUserId, type: 'like', message: 'Someone liked your post on ZUKA.' });
    }
  }
  async function handleToggleComments() {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next) {
      try {
        const { data } = await supabase.from('comments').select('*').eq('post_id', post.id).order('created_at', { ascending: true });
        if (Array.isArray(data)) {
          const uids = [...new Set(data.map((cm) => cm.user_id).filter(Boolean))];
          const { data: profs } = uids.length ? await supabase.from('profiles').select('id, full_name, username, avatar_url, is_verified').in('id', uids) : { data: [] };
          const pMap = {}; if (Array.isArray(profs)) profs.forEach((p) => { pMap[String(p.id)] = p; });
          const mapped = data.map((cm) => { const ow = cm.user_id ? pMap[String(cm.user_id)] : null; return { ...cm, author_name: ow?.full_name || ow?.username || cm.author_name || "User", avatar_url: ow?.avatar_url || cm.avatar_url || "", is_verified: Boolean(ow?.is_verified || cm.is_verified) }; });
          setComments(mapped);
          try { localStorage.setItem(`zuka_post_cmts_${post.id}`, JSON.stringify(mapped)); } catch {}
        }
      } catch (_) {}
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    const txt = commentText.trim();
    if (Date.now() - (window.__zukaLastCmt || 0) < 3000) { setToastMsg("Please wait a moment before commenting again."); return; }
    if (/\b(porn|xxx|nude|bit\.ly|tinyurl)\b/i.test(txt)) { setToastMsg("Blocked by ZUKA Safety Filter."); return; }
    window.__zukaLastCmt = Date.now();
    if (!txt && !pendingVoiceAudio) return;
    setCommentText('');
    setCommentsCount((c) => c + 1); setComments((prev) => [...prev, { id: `c-${Date.now()}`, author_name: userProfile?.full_name || userProfile?.username || currentUser?.user_metadata?.full_name || currentUser?.email?.split("@")[0] || "User", content: txt || "Voice note", audio_url: pendingVoiceAudio?.url || null }]); const vBlob = pendingVoiceAudio?.blob; clearPendingVoiceAudio();
    if (true) {
      try {
        let aUrl = null; if (vBlob) { const fn = `post_${post.id}_${Date.now()}.webm`; const up = await supabase.storage.from("voice-comments").upload(fn, vBlob); if (!up.error) aUrl = supabase.storage.from("voice-comments").getPublicUrl(fn).data.publicUrl; } await supabase.from('comments').insert({ post_id: post.id, user_id: currentUserId, content: txt || "Voice note", audio_url: aUrl });
        sendZukaNotification({ receiverId: post.user_id, senderId: currentUserId, type: 'comment', message: `New comment on your post: "${txt.slice(0, 60)}"` });
      } catch (_) {}
    }
  }

  async function handleShare() {
    const shareText = `${authorName}: ${cleanText}`.slice(0, 200); const shareUrl = location.origin+"/share"+"?"+new URLSearchParams({title:shareText||"Post on ZUKA",img:post.image_url||"",go:location.href});
    if (navigator.share) {
      try { await navigator.share({ title: 'ZUKA', text: shareText, url: shareUrl }); return; } catch (_) {}
    }
    try { await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`); } catch (_) {}
    showToast('Link copied');
  }

  async function handleSaveEditedPost(e) {
    e.preventDefault();
    setEditingPost(false);
    showToast('Post updated');
    if (!isLiveOrDemo) {
      try { await supabase.from('posts').update({ content: contentText }).eq('id', post.id); } catch (_) {}
    }
  }

  async function handleDelete() {
    setMenuOpen(false);
    if (!isLiveOrDemo) {
      try { await supabase.from('posts').delete().eq('id', post.id); } catch (_) {}
    }
    if (onDeletePost) onDeletePost(post.id);
  }

  return (
    <article style={{ backgroundColor: '#FFFFFF', borderTop: '1px solid #E4E6EB', borderBottom: '1px solid #E4E6EB', marginTop: '8px', position: 'relative' }}>
      {toastMsg && (
        <div style={{ position: 'fixed', top: '112px', left: '50%', transform: 'translateX(-50%)', zIndex: 90, backgroundColor: '#1877F2', color: '#FFFFFF', padding: '9px 18px', borderRadius: '22px', fontSize: '13px', fontWeight: 700, boxShadow: '0 4px 12px rgba(0,0,0,0.25)', whiteSpace: 'nowrap' }}>
          {toastMsg}
        </div>
      )}

      {pinned && (
        <div style={{ padding: '6px 12px 0', fontSize: '12px', fontWeight: 700, color: '#65676B', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Pin size={13} color="#1877F2" /> Pinned post
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '12px 12px 6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
          <div
            onClick={() => postAuthorId && openProf({ id: postAuthorId, full_name: authorName, avatar_url: post.avatar_url, is_verified: post.is_verified })}
            style={{ position: 'relative', width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#1877F2', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '16px', flexShrink: 0, cursor: postAuthorId ? 'pointer' : 'default' }}
          >
            {authorOnline && <span style={{ position: "absolute", right: "-1px", bottom: "-1px", width: "12px", height: "12px", borderRadius: "50%", backgroundColor: "#31A24C", border: "2px solid #FFFFFF", zIndex: 2 }} />}{post.avatar_url ? <img src={post.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : authorName.charAt(0).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '16px', color: '#050505', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
              <span onClick={() => postAuthorId && openProf({ id: postAuthorId, full_name: authorName, avatar_url: post.avatar_url, is_verified: post.is_verified })} style={{ cursor: postAuthorId ? 'pointer' : 'default' }}>
                {authorName}
              </span>
              {post.is_verified && <ZukaBadge size={16} />}
              {!isOwner && currentUserId && !followed && (
                <button type="button" onClick={async () => { setFollowed(true); setFCount((c) => c + 1); if (post.group_id) await supabase.from("group_members").insert({ group_id: post.group_id, user_id: currentUserId }); else await supabase.from("follows").insert({ follower_id: currentUserId, following_id: post.user_id }); }} style={{ background: "none", border: "none", color: "#1877F2", fontWeight: 700, fontSize: "14px", padding: "0 2px", cursor: "pointer" }}>
                  • {post.group_id ? "Join" : "Follow"}
                </button>
              )}
            </div>
            <div style={{ fontSize: '12px', color: '#65676B', marginTop: '1px' }}>{fCount > 0 && <>{fCount >= 1000 ? (fCount/1000).toFixed(1).replace(/\.0$/,"") + "K" : fCount} followers • </>}{post.is_boosted ? <span style={{ fontWeight: 600 }}>Sponsored{post.boost_location && post.boost_location !== 'All' ? ` • ${post.boost_location}` : ''}</span> : formatTimeAgo(post.created_at)} · {parsedAudio ? <span onClick={() => setAudioSheetOpen(true)} style={{ color: "#050505", fontWeight: 600, cursor: "pointer" }}>🎵 {parsedAudio.title} · </span> : null}🌐</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="More options" style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'none', border: 'none', color: '#65676B', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <MoreHorizontal size={20} />
          </button>
          <button type="button" onClick={() => onDeletePost && onDeletePost(post.id)} aria-label="Hide post" style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'none', border: 'none', color: '#65676B', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>
      </div>
      {editingPost ? (
        <form onSubmit={handleSaveEditedPost} style={{ padding: '6px 12px 10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <textarea rows={3} value={cleanText} onChange={(e) => setContentText(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '15px', boxSizing: 'border-box' }} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setEditingPost(false)} style={{ padding: '7px 14px', borderRadius: '6px', border: 'none', backgroundColor: '#E4E6EB', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
            <button type="submit" style={{ padding: '7px 14px', borderRadius: '6px', border: 'none', backgroundColor: '#1877F2', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>Save</button>
          </div>
        </form>
      ) : (
        cleanText && (() => {
          const lines = cleanText.split("\n");
          const isLong = cleanText.length > 160 || lines.length > 2;
          const shortText = isLong && !textExpanded
            ? lines.slice(0, 2).join("\n").slice(0, 160).trimEnd()
            : cleanText;
          return (
            <div style={{ padding: "4px 12px 12px", fontSize: "17px", color: "#050505", lineHeight: "1.48", whiteSpace: "pre-line", wordBreak: "break-word" }}>
              {shortText}
              {isLong && !textExpanded && (
                <>
                  {"... "}
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => { e.stopPropagation(); setTextExpanded(true); }}
                    style={{ color: "#65676B", fontWeight: 600, cursor: "pointer" }}
                  >
                    See more</span></>)}{isLong && textExpanded && (<span role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); setTextExpanded(false); }} style={{ color: "#65676B", fontWeight: 600, cursor: "pointer", marginLeft: "6px" }}>See less</span>)}
            </div>
          );
        })()
      )}
      {Number(post.fundraiser_goal) > 0 && (() => {
        const goal = Number(post.fundraiser_goal || 0);
        const raised = Number(post.fundraiser_raised || 0);
        const pct = Math.min(100, Math.round((raised / Math.max(1, goal)) * 100));
        return (
          <div style={{ margin: "4px 12px 10px", padding: "10px 12px", borderRadius: "10px", backgroundColor: "#F0F2F5", border: "1px solid #E4E6EB" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <div><div style={{ fontWeight: 700, fontSize: "15.5px", color: "#050505" }}>{post.fundraiser_title || "Fundraiser"}</div><div style={{ fontSize: "12px", color: "#65676B" }}>Raised TZS {raised.toLocaleString()} of {goal.toLocaleString()} ({pct}%)</div></div>
              <button type="button" onClick={() => setGiftOpen(true)} style={{ padding: "6px 12px", borderRadius: "8px", border: "none", backgroundColor: "#1877F2", color: "#FFF", fontWeight: 700, fontSize: "12px", cursor: "pointer" }}>Contribute</button>
            </div>
            <div style={{ height: "6px", borderRadius: "99px", backgroundColor: "#D8DADF", overflow: "hidden" }}><div style={{ width: pct + "%", height: "100%", backgroundColor: "#1877F2" }} /></div>
          </div>
        );
      })()}

      {post.image_url && (
        isVideo
          ? <div onClick={() => { if (feedVidRef.current) feedVidRef.current.pause(); const reelPayload = { id: "post-" + post.id, post_id: post.id, user_id: post.user_id, author_name: post.author_name || "User", author_avatar: authorAvatar, verified: Boolean(post.verified || post.is_verified), video_url: post.image_url, caption: post.content || "", music: "Original audio", likes: likesCount, liked: liked, likesList: [], commentsList: comments, created_at: post.created_at }; window.__ZUKA_OPEN_REEL__ = reelPayload; window.dispatchEvent(new CustomEvent("zuka:open-reel", { detail: reelPayload })); }} style={{ position: "relative", width: "100%", aspectRatio: videoPortrait ? "9 / 14" : "16 / 9", minHeight: "340px", maxHeight: "520px", objectFit: "cover", objectPosition: "top center", backgroundColor: "#000", overflow: "hidden", cursor: "pointer" }}><video ref={feedVidRef} src={post.image_url} autoPlay loop muted={videoMuted} playsInline preload="metadata" onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth && v.videoHeight) setVideoPortrait(v.videoHeight >= v.videoWidth); setVideoTimeStr(fmtVidSec(v.duration)); e.currentTarget.play().catch(() => {}); }} onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) { setVideoProg((v.currentTime / v.duration) * 100); setVideoTimeStr(fmtVidSec(Math.max(0, v.duration - v.currentTime))); } }} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block", pointerEvents: "none" }} />{parsedAudio && (<button type="button" onClick={(e) => { e.stopPropagation(); if (typeof handleToggleAudio === "function") handleToggleAudio(); else if (typeof toggleAudio === "function") toggleAudio(); else if (typeof setAudioPlaying === "function") setAudioPlaying(p => !p); }} aria-label="Post audio speaker" style={{ position: "absolute", right: "12px", bottom: "12px", width: "34px", height: "34px", borderRadius: "50%", backgroundColor: "rgba(0,0,0,0.68)", border: "none", color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", zIndex: 20 }}>{(typeof audioPlaying !== "undefined" && audioPlaying) ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>)}<div onClick={(e) => { e.stopPropagation(); if (feedVidRef.current) feedVidRef.current.pause(); const rp = { id: 'post-' + post.id, post_id: post.id, user_id: post.user_id, author_name: userProfile?.full_name || userProfile?.username || currentUser?.user_metadata?.full_name || currentUser?.email?.split("@")[0] || "User", author_avatar: post.author_avatar || '', verified: Boolean(post.verified || post.is_verified), video_url: post.image_url, caption: post.content || '', music: 'Original audio', likes: 0, liked: false, likesList: [], commentsList: [], created_at: post.created_at }; window.__ZUKA_OPEN_REEL__ = rp; window.dispatchEvent(new CustomEvent('zuka:open-reel', { detail: rp })); }} style={{ position: 'absolute', inset: 0, zIndex: 5, cursor: 'pointer' }} />{videoTimeStr && <span style={{ position: "absolute", top: "10px", right: "10px", backgroundColor: "rgba(0,0,0,0.62)", color: "#FFF", fontSize: "11.5px", fontWeight: 700, padding: "2px 7px", borderRadius: "6px" }}>{videoTimeStr}</span>}<button type="button" onClick={(e) => { e.stopPropagation(); setVideoMuted((m) => { const next = !m; window.__ZUKA_FEED_MUTED__ = next; return next; }); }} style={{ position: "absolute", bottom: "12px", right: "12px", width: "32px", height: "32px", borderRadius: "50%", border: "none", backgroundColor: "rgba(0,0,0,0.62)", zIndex: 10, color: "#FFF", fontSize: "14px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>{videoMuted ? "🔇" : "🔊"}</button><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "2.5px", backgroundColor: "rgba(255,255,255,0.25)" }}><div style={{ width: videoProg + "%", height: "100%", backgroundColor: "#1877F2" }} /></div></div>
          : <div ref={photoMediaRef} style={{ position: "relative", width: "100%", minHeight: String(post?.id||"").startsWith("live-news-") ? "auto" : "320px", backgroundColor: "#F0F2F5", display: "block" }}><img decoding="async" src={post.image_url} alt="" onLoad={() => setImgLoaded(true)} onClick={() => setPhotoOpen(true)} style={{ width: "100%", height: "auto", maxHeight: "82vh", objectFit: "contain", backgroundColor: "transparent", display: "block", cursor: "pointer", opacity: imgLoaded ? 1 : 0, transition: "opacity 0.2s ease" }} />{parsedAudio && (<button type="button" onClick={(e) => { e.stopPropagation(); if (!audioRef.current) return; if (audioPlaying) { audioRef.current.pause(); setAudioPlaying(false); window.__ZUKA_FEED_MUTED__ = true; } else { window.__ZUKA_FEED_MUTED__ = false; audioRef.current.play().catch(() => {}); setAudioPlaying(true); } }} style={{ position: "absolute", bottom: "12px", right: "12px", width: "32px", height: "32px", borderRadius: "50%", border: "none", backgroundColor: "rgba(0,0,0,0.62)", zIndex: 10, color: "#FFF", fontSize: "14px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>{audioPlaying ? "🔊" : "🔇"}</button>)}</div>
      )}

      {(likesCount > 0 || commentsCount > 0 || sharesCount > 0 || (isVideo && viewsCount > 0)) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', fontSize: '13px', color: '#65676B' }}>
          <span onClick={likesCount > 0 ? handleOpenLikers : undefined} style={{ cursor: likesCount > 0 ? 'pointer' : 'default', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {likesCount > 0 && (<><span style={{ width: '18px', height: '18px', borderRadius: '50%', backgroundColor: '#1877F2', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><ThumbsUp size={11} fill="#FFFFFF" color="#FFFFFF" /></span><span>{likesCount}</span></>)}
          </span>
          <div style={{ display: 'flex', gap: '10px' }}>
            {commentsCount > 0 && <span onClick={handleToggleComments} style={{ cursor: 'pointer' }}>{commentsCount} {commentsCount === 1 ? 'comment' : 'comments'}</span>}
            {sharesCount > 0 && <span>{sharesCount} {sharesCount === 1 ? 'share' : 'shares'}</span>}
            {isVideo && viewsCount > 0 && <span>{viewsCount} views</span>}
          </div>
        </div>
      )}
      <div style={{ display: 'flex', gap: '8px', padding: '4px 12px 10px' }}>
        <button type="button" onClick={handleLike} style={{ flex: 1, height: '36px', borderRadius: '20px', border: 'none', backgroundColor: '#F0F2F5', color: liked ? '#1877F2' : '#65676B', fontWeight: 600, fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer' }}><ThumbsUp size={18} fill={liked ? '#1877F2' : 'none'} color={liked ? '#1877F2' : '#65676B'} /> {likesCount > 0 ? likesCount : 'Like'}</button>
        <button type="button" onClick={handleToggleComments} style={{ flex: 1, height: '36px', borderRadius: '20px', border: 'none', backgroundColor: '#F0F2F5', color: '#65676B', fontWeight: 600, fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer' }}><MessageCircle size={18} /> {commentsCount > 0 ? commentsCount : 'Comment'}</button>
        <button type="button" onClick={handleShare} style={{ flex: 1, height: '36px', borderRadius: '20px', border: 'none', backgroundColor: '#F0F2F5', color: '#65676B', fontWeight: 600, fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer' }}><Share2 size={18} /> {sharesCount > 0 ? sharesCount : 'Share'}</button>
        <button type="button" onClick={() => setGiftOpen(true)} style={{ height: '36px', padding: '0 12px', borderRadius: '20px', border: '1px solid rgba(245,158,11,0.32)', background: 'linear-gradient(135deg, rgba(254,243,199,0.55), rgba(253,230,138,0.35))', color: '#B45309', fontWeight: 700, fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', animation: 'zukaGiftGlow 2.4s infinite ease-in-out' }}>{hideGifts ? '✨✨✨✨' : (giftsCount > 0 ? `✨ ${giftsCount}` : '✨ Gift')}</button>
          
      </div>

      <ZukaErrorBoundary name="PostInteractions">{commentsOpen && (
        <div style={{ padding: '10px 12px 12px', borderTop: '1px solid #E4E6EB' }}>
          {(Array.isArray(comments) ? comments : []).map((c) => {
            const cLiked = Boolean(commentLikes[c.id]);
            const reps = commentReplies[c.id] || [];
            return (
              <div key={c.id} style={{ display: 'flex', gap: '8px', marginBottom: '10px', alignItems: 'flex-start' }}>
                <div onClick={() => (c.user_id || c.author_id) && openProf(c.user_id || c.author_id, c.author_name, c.avatar_url)} style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#1877F2', color: '#FFFFFF', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0, cursor: 'pointer' }}>
                  {c.avatar_url ? <img src={c.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (c.author_name || 'Z').charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><div onContextMenu={(e) => { if ((String(post?.user_id || '') === String(currentUserId || '') || String(c.user_id || c.author_id || '') === String(currentUserId || ''))) { e.preventDefault(); (async () => { if (!window.confirm('Delete this comment?')) return; await supabase.from('comments').delete().eq('id', c.id); setComments((prev) => prev.filter((x) => x.id !== c.id)); setCommentsCount((n) => Math.max(0, n - 1)); })(); } }} style={{ display: 'inline-block', maxWidth: '100%', backgroundColor: '#F0F2F5', borderRadius: '18px', padding: '8px 12px' }}>
                    <strong onClick={() => (c.user_id || c.author_id) && openProf(c.user_id || c.author_id, c.author_name, c.avatar_url)} style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '13px', color: '#050505' }}>{c.author_name}{c.is_verified && <VerifiedBadge size={13} />}</strong>
                    <div style={{ fontSize: '14px', color: '#050505', lineHeight: 1.35, wordBreak: 'break-word' }}>{c.audio_url ? (<div style={{ display: "flex", flexDirection: "column", gap: "4px", marginTop: "4px" }}>{c.content && c.content !== "Voice note" && <span>{c.content}</span>}<ZukaVoicePlayer src={c.audio_url} /></div>) : c.content}</div>
                  </div>
                  {(String(post?.user_id || '') === String(currentUserId || '') || String(c.user_id || c.author_id || '') === String(currentUserId || '')) && (<button type="button" onClick={async () => { if (!window.confirm('Delete this comment?')) return; await supabase.from('comments').delete().eq('id', c.id); setComments((prev) => prev.filter((x) => x.id !== c.id)); setCommentsCount((n) => Math.max(0, n - 1)); }} title="Delete comment" style={{ background: 'none', border: 'none', color: '#65676B', fontSize: '16px', fontWeight: 700, padding: '2px 6px', cursor: 'pointer' }}>⋮</button>)}</div><div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '3px 8px 0', fontSize: '12px', fontWeight: 600 }}>
                    <span onClick={() => setCommentLikes((prev) => ({ ...prev, [c.id]: !prev[c.id] }))} style={{ cursor: 'pointer', color: cLiked ? '#1877F2' : '#65676B' }}>Like</span>
                    <span onClick={() => { setReplyTarget({ id: c.id, name: c.author_name }); setCommentText(`@${c.author_name} `); commentInputRef.current?.focus(); }} style={{ cursor: 'pointer', color: '#65676B' }}>Reply</span>
                    {cLiked && (<span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#65676B' }}>1 <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#1877F2', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><ThumbsUp size={9} fill="#FFFFFF" color="#FFFFFF" /></span></span>)}
                  </div>
                  {reps.map((r) => (<div key={r.id} style={{ display: 'flex', gap: '6px', marginTop: '6px', alignItems: 'flex-start' }}><div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#1877F2', color: '#FFFFFF', fontWeight: 700, fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>{r.avatar_url ? <img src={r.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (r.author_name || 'Z').charAt(0).toUpperCase()}</div><div style={{ backgroundColor: '#F0F2F5', borderRadius: '16px', padding: '6px 10px', fontSize: '13px' }}><strong style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '12px' }}>{r.author_name}{r.is_verified && <VerifiedBadge size={12} />}</strong><div style={{ color: '#050505' }}>{r.content}</div></div></div>))}
                </div>
              </div>
            );
          })}
          {replyTarget && (<div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#65676B', padding: '4px 8px', backgroundColor: '#F0F2F5', borderRadius: '10px', marginBottom: '6px' }}><span>Replying to <b>{replyTarget.name}</b></span><span onClick={() => { setReplyTarget(null); setCommentText(''); }} style={{ cursor: 'pointer', fontWeight: 700 }}>×</span></div>)}
          {pendingVoiceAudio && (<div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 8px", marginTop: "6px", backgroundColor: "#F0F2F5", borderRadius: "12px" }}><ZukaVoicePlayer src={pendingVoiceAudio.url} /><button type="button" onClick={clearPendingVoiceAudio} style={{ width: "26px", height: "26px", borderRadius: "50%", border: "none", backgroundColor: "#E4E6EB", color: "#050505", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><X size={14} /></button></div>)}<form onSubmit={handleAddComment} style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
            <input ref={commentInputRef} type="text" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder={replyTarget ? `Reply to ${replyTarget.name}...` : 'Write a comment...'} style={{ flex: 1, height: '36px', borderRadius: '18px', border: 'none', backgroundColor: '#F0F2F5', padding: '0 14px', fontSize: '14px', outline: 'none' }} /><button type="button" onClick={toggleVoiceComment} style={{ width: "36px", height: "36px", borderRadius: "50%", border: "none", backgroundColor: recording ? "#DC2626" : "#F0F2F5", color: recording ? "#FFF" : "#050505", display: "flex", alignItems: "center", justifyContent: "center" }}>{recording ? <Square size={14} /> : <Mic size={16} />}</button>
            <button type="submit" style={{ width: '36px', height: '36px', borderRadius: '50%', border: 'none', backgroundColor: '#1877F2', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Send size={15} /></button>
          </form>
        </div>
      )}

      {menuOpen && (
        <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 65, backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: '680px', borderTopLeftRadius: '16px', borderTopRightRadius: '16px', padding: '10px 14px 20px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ width: '40px', height: '4px', backgroundColor: '#CED0D4', borderRadius: '2px', margin: '0 auto 6px' }} />
            <button type="button" onClick={() => { setMenuOpen(false); toggleSavePost({ ...post, content: contentText }); showToast('Saved successfully'); }} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#F0F2F5', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', color: '#050505', textAlign: 'left' }}>
              <Bookmark size={20} /> Save post
            </button>
            {isOwner && (
                <>
                  <button type="button" onClick={() => { setMenuOpen(false); setBoostOpen(true); }} style={{ padding: "12px", borderRadius: "10px", border: "none", backgroundColor: "#F0F2F5", fontWeight: 700, fontSize: "15px", display: "flex", alignItems: "center", gap: "12px", cursor: "pointer", color: "#050505", textAlign: "left" }}><span style={{ fontSize: "18px" }}>🚀</span> Boost post</button>
                <button type="button" onClick={() => { setMenuOpen(false); setPinned(!pinned); showToast(!pinned ? 'Pinned to profile' : 'Unpinned'); }} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#F0F2F5', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', color: '#050505', textAlign: 'left' }}>
                  <Pin size={20} /> {pinned ? 'Unpin post' : 'Pin post'}
                </button>
                <button type="button" onClick={() => { setMenuOpen(false); setEditingPost(true); }} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#F0F2F5', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', color: '#050505', textAlign: 'left' }}>
                  <Edit3 size={20} /> Edit post
                </button>
              </>
            )}
            {!isOwner && (
              <>
                <button type="button" onClick={() => { setMenuOpen(false); if (onDeletePost) onDeletePost(post.id); showToast('Post hidden'); }} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#F0F2F5', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', color: '#050505', textAlign: 'left' }}>
                  <EyeOff size={20} /> Hide post
                </button>
                <button type="button" onClick={() => { setMenuOpen(false); setFollowed(false); showToast(`Unfollowed ${authorName}`); }} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#F0F2F5', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', color: '#050505', textAlign: 'left' }}>
                  <UserMinus size={20} /> Unfollow {authorName}
                </button>
              </>
            )}
            {isCeoViewer && !isLiveOrDemo && (<button type="button" onClick={async () => { const next = !isFeatured; setMenuOpen(false); const { error } = await supabase.rpc('ceo_toggle_pin_post', { p_post_id: String(post.id), p_pin: next }); if (error) { showToast(error.message); return; } setIsFeatured(next); showToast(next ? 'Marked as Suggested for you' : 'Removed from Suggested'); }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', border: 'none', background: 'none', fontSize: '15px', fontWeight: 600, color: '#050505', cursor: 'pointer', textAlign: 'left' }}><span>✦</span> {isFeatured ? 'Remove from Suggested' : 'Feature Post (Suggested for you)'}</button>)}
            <button type="button" onClick={() => { setMenuOpen(false); handleShare(); }} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#F0F2F5', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', color: '#050505', textAlign: 'left' }}>
              <Link2 size={20} /> Copy link
            </button>
            {isOwner ? (
              <button type="button" onClick={handleDelete} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#FFEBEE', color: '#D32F2F', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', textAlign: 'left' }}>
                <Trash2 size={20} /> Move to trash
              </button>
            ) : (
              <button type="button" onClick={() => { setMenuOpen(false); showToast('Post reported'); }} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#FFEBEE', color: '#D32F2F', fontWeight: 700, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', textAlign: 'left' }}>
                <AlertCircle size={20} /> Report post
              </button>
            )}
          </div>
        </div>
      )}

      {likesOpen && (
        <div onClick={() => setLikesOpen(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', width: '100%', maxWidth: '380px', maxHeight: '70vh', overflowY: 'auto', padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E4E6EB', paddingBottom: '10px', marginBottom: '10px' }}>
              <span style={{ fontWeight: 700, fontSize: '15px' }}>👍 People who reacted ({likesCount})</span>
              <button type="button" onClick={() => setLikesOpen(false)} style={{ border: 'none', backgroundColor: '#E4E6EB', borderRadius: '50%', width: '28px', height: '28px', fontWeight: 700, cursor: 'pointer' }}>✕</button>
            </div>
            {loadingLikers ? <div style={{ padding: '16px', textAlign: 'center', color: '#65676B', fontSize: '13px' }}>Loading...</div> : likersList.length === 0 ? <div style={{ padding: '16px', textAlign: 'center', color: '#65676B', fontSize: '13px' }}>👍 {likesCount} likes</div> : likersList.map((u) => (
              <div key={u.id} onClick={() => { setLikesOpen(false); openProf(u.id, u.full_name || u.username, u.avatar_url); }} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 4px', cursor: 'pointer', borderBottom: '1px solid #F0F2F5' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#1877F2', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, overflow: 'hidden', flexShrink: 0 }}>{u.avatar_url ? <img src={u.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (u.full_name || u.username || 'Z')[0].toUpperCase()}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, fontSize: '14px' }}><span>{u.full_name || u.username || 'ZUKA Member'}</span><ZukaBadge userId={u.id} verified={u.is_verified} size={14} /></div>
              </div>
            ))}
          </div>
        </div>
      )}
      {photoOpen && (
        <PhotoViewer
          post={{ ...post, content: String(contentText || '').replace(/\[zuka_audio:([^|\]]+)\|[^\]]+\]/g, (_, t) => '🎵 ' + String(t || '').replace(/_/g, ' ').trim()).trim() }}
          liked={liked}
          likesCount={likesCount}
          commentsCount={comments.length}
          onClose={() => setPhotoOpen(false)}
          onLike={handleLike}
          onComment={() => setCommentsOpen(true)}
          onShare={handleShare}
          onHidePost={() => onDeletePost && onDeletePost(post.id)}
        />
      )}
      {parsedAudio && (

          <audio ref={audioRef} src={parsedAudio.url} onEnded={() => setAudioPlaying(false)} style={{ display: "none" }} />







      )}
      
    {viewersOpen && (<div onClick={() => setViewersOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 13600, backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}><div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '500px', maxHeight: '70vh', backgroundColor: '#FFF', borderTopLeftRadius: '16px', borderTopRightRadius: '16px', padding: '14px 16px', overflowY: 'auto' }}><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontWeight: 700 }}><span>Video Views ({viewsCount})</span><button type="button" onClick={() => setViewersOpen(false)} style={{ border: 'none', background: '#E4E6EB', borderRadius: '50%', width: '28px', height: '28px' }}>✕</button></div>{viewersList.length === 0 ? <p style={{ color: '#65676B', fontSize: '14px' }}>{viewsCount} views</p> : viewersList.map((u) => (<div key={u.id} onClick={() => { setViewersOpen(false); onOpenProfile && onOpenProfile(u.id); }} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0', cursor: 'pointer' }}><img src={u.avatar_url || 'https://ui-avatars.com' + encodeURIComponent(u.full_name || 'Member')} alt="" style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }} /><span style={{ fontWeight: 600 }}>{u.full_name || u.username || 'Member'}</span></div>))}</div></div>)}
      {videoFullOpen && (<div style={{ position: "fixed", inset: 0, zIndex: 13500, backgroundColor: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}><video ref={fullVidRef} src={post.image_url} autoPlay loop muted={videoMuted} playsInline onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) setVideoProg((v.currentTime / v.duration) * 100); if (!viewLoggedRef.current && v.currentTime >= 1.5 && post?.id) { viewLoggedRef.current = true; setViewsCount((c) => c + 1); supabase.rpc('record_video_view', { p_type: 'post', p_id: String(post.id), p_viewer: currentUserId || null }).then(() => {}).catch(() => {}); } }} onClick={(e) => { const v = e.currentTarget; if (v.paused) { v.play().catch(() => {}); setFullPaused(false); } else { v.pause(); setFullPaused(true); } }} style={{ width: "100%", height: "100%", objectFit: videoPortrait ? "cover" : "contain" }} />{fullPaused && <div style={{ position: "absolute", width: "64px", height: "64px", borderRadius: "50%", backgroundColor: "rgba(0,0,0,0.55)", color: "#FFF", fontSize: "26px", display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>▶</div>}<div style={{ position: "absolute", top: "14px", left: "14px", right: "14px", display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 10 }}><button type="button" onClick={() => { setVideoFullOpen(false); setVideoMuted(true); }} style={{ width: "38px", height: "38px", borderRadius: "50%", border: "none", backgroundColor: "rgba(0,0,0,0.5)", color: "#FFF", fontSize: "20px", fontWeight: 700, cursor: "pointer" }}>&lt;</button><span style={{ color: "#FFF", fontWeight: 700, fontSize: "16px", textShadow: "0 1px 4px rgba(0,0,0,0.75)" }}>Reels</span><button type="button" onClick={() => setVideoMuted((m) => !m)} style={{ width: "38px", height: "38px", borderRadius: "50%", border: "none", backgroundColor: "rgba(0,0,0,0.5)", color: "#FFF", fontSize: "16px", cursor: "pointer" }}>{videoMuted ? "🔇" : "🔊"}</button></div><div style={{ position: "absolute", right: "12px", bottom: "94px", display: "flex", flexDirection: "column", alignItems: "center", gap: "18px", zIndex: 10 }}><button type="button" onClick={handleLike} style={{ background: "none", border: "none", color: "#FFF", display: "flex", flexDirection: "column", alignItems: "center", cursor: "pointer" }}><span style={{ fontSize: "26px" }}>{liked ? "❤️" : "👍"}</span><span style={{ fontSize: "12px", fontWeight: 700 }}>{likesCount}</span></button><button type="button" onClick={() => setCommentsOpen((c) => !c)} style={{ background: "none", border: "none", color: "#FFF", display: "flex", flexDirection: "column", alignItems: "center", cursor: "pointer" }}><span style={{ fontSize: "25px" }}>💬</span><span style={{ fontSize: "12px", fontWeight: 700 }}>{comments.length}</span></button><button type="button" onClick={() => { if (navigator.share) { navigator.share({ title: post.author_name, url: post.image_url }).catch(() => {}); } else if (navigator.clipboard) { navigator.clipboard.writeText(post.image_url); } }} style={{ background: "none", border: "none", color: "#FFF", display: "flex", flexDirection: "column", alignItems: "center", cursor: "pointer" }}><span style={{ fontSize: "25px" }}>↗</span><span style={{ fontSize: "12px", fontWeight: 700 }}>Share</span></button></div><div style={{ position: "absolute", left: "14px", right: "76px", bottom: "26px", zIndex: 10, color: "#FFF", textShadow: "0 1px 4px rgba(0,0,0,0.85)" }}><div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}><img src={post.author_avatar || ""} alt="" style={{ width: "36px", height: "36px", borderRadius: "50%", objectFit: "cover", border: "2px solid #FFF" }} /><span style={{ fontWeight: 700, fontSize: "14.5px" }}>{post.author_name}</span><ZukaBadge userId={post.user_id} size={15} /></div>{cleanText && <div style={{ fontSize: "15.5px", marginBottom: "4px" }}>{cleanText}</div>}<div style={{ fontSize: "12px", opacity: 0.9 }}>🎵 Original audio</div></div><input type="range" min="0" max="100" value={videoProg} onChange={(e) => { const v = fullVidRef.current; if (v && v.duration) v.currentTime = (Number(e.target.value) / 100) * v.duration; }} style={{ position: "absolute", left: "12px", right: "12px", bottom: "8px", zIndex: 10, accentColor: "#FFF" }} />{commentsOpen && (<div onClick={() => setCommentsOpen(false)} style={{ position: "absolute", inset: 0, zIndex: 20, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end" }}><div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxHeight: "65dvh", backgroundColor: "#FFF", borderRadius: "16px 16px 0 0", padding: "14px", display: "flex", flexDirection: "column" }}><div style={{ fontWeight: 700, fontSize: "15px", textAlign: "center", paddingBottom: "10px", borderBottom: "1px solid #E4E6EB" }}>Comments ({comments.length})</div><div style={{ flex: 1, overflowY: "auto", padding: "10px 0" }}>{(Array.isArray(comments) ? comments : []).map((c) => (<div key={c.id} style={{ marginBottom: "8px", marginLeft: String(c.content || "").startsWith("@") ? "36px" : "0px", borderLeft: String(c.content || "").startsWith("@") ? "2px solid #CCD0D5" : "none", backgroundColor: "#F0F2F5", padding: "8px 12px", borderRadius: "12px" }}><div style={{ fontWeight: 700, fontSize: "12.5px" }}>{c.author_name || "User"}<ZukaBadge userId={c.user_id} size={13} /></div><div style={{ fontSize: "15.5px" }}>{c.audio_url ? (<div style={{ display: "flex", flexDirection: "column", gap: "4px", marginTop: "4px" }}>{c.content && c.content !== "Voice note" && <span>{c.content}</span>}<ZukaVoicePlayer src={c.audio_url} /></div>) : c.content}</div><div style={{ display: "flex", gap: "12px", marginTop: "4px", fontSize: "12px", fontWeight: 700, color: "#65676B" }}><button type="button" onClick={() => setLikedCommentIds((p) => ({ ...p, [c.id]: !p[c.id] }))} style={{ background: "none", border: "none", padding: 0, color: likedCommentIds[c.id] ? "#1877F2" : "#65676B", fontWeight: 700, cursor: "pointer" }}>{likedCommentIds[c.id] ? "Liked" : "Like"}</button><button type="button" onClick={() => setCommentText(`@${c.author_name || "User"} `)} style={{ background: "none", border: "none", padding: 0, color: "#65676B", fontWeight: 700, cursor: "pointer" }}>Reply</button></div></div>))}</div>{pendingVoiceAudio && (<div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 8px", marginTop: "6px", backgroundColor: "#F0F2F5", borderRadius: "12px" }}><ZukaVoicePlayer src={pendingVoiceAudio.url} /><button type="button" onClick={clearPendingVoiceAudio} style={{ width: "26px", height: "26px", borderRadius: "50%", border: "none", backgroundColor: "#E4E6EB", color: "#050505", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><X size={14} /></button></div>)}<form onSubmit={handleAddComment} style={{ display: "flex", gap: "8px", paddingTop: "8px", borderTop: "1px solid #E4E6EB" }}><input type="text" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a comment..." style={{ flex: 1, padding: "9px 12px", borderRadius: "20px", border: "1px solid #CCD0D5", fontSize: "15.5px" }} /><button type="button" onClick={toggleVoiceComment} style={{ width: "36px", height: "36px", borderRadius: "50%", border: "none", backgroundColor: recording ? "#DC2626" : "#F0F2F5", color: recording ? "#FFF" : "#050505", display: "flex", alignItems: "center", justifyContent: "center" }}>{recording ? <Square size={14} /> : <Mic size={16} />}</button><button type="submit" style={{ padding: "8px 14px", borderRadius: "20px", border: "none", backgroundColor: "#1877F2", color: "#FFF", fontWeight: 700 }}>Send</button></form></div></div>)}</div>)}
      {(() => { const fMatch = String(post?.content || "").match(/\?foundation=([a-zA-Z0-9-]+)/); const fPost = fMatch ? { ...post, id: "foundation:" + fMatch[1] } : post; return (<>{fMatch && <div style={{ padding: "8px 12px" }}>{fData && (() => { const pct = safePercent(fData.raised_amount, fData.goal_amount); return (<div style={{ marginBottom: "8px" }}><div style={{ height: 8, background: "#E4E6EB", borderRadius: 9, overflow: "hidden", marginBottom: "4px" }}><div style={{ width: pct + "%", height: "100%", background: "#42B72A", borderRadius: 9 }} /></div><small style={{ color: "#65676B", fontWeight: 600 }}>Raised: {Number(fData.raised_amount || 0).toLocaleString()} / {Number(fData.goal_amount || 0).toLocaleString()} ({pct}%)</small></div>); })()}<button type="button" onClick={() => setGiftOpen(true)} style={{ width: "100%", background: "#1877F2", color: "#fff", border: 0, borderRadius: 8, padding: "10px", fontWeight: 700, cursor: "pointer" }}>🤝 Donate Now</button></div>}{giftOpen && <CreatorGiftModal post={fPost} currentUserId={currentUserId} isOwner={String(currentUserId || "") === String(post?.user_id || "")} hideGifts={hideGifts} onTogglePrivacy={async () => { const next = !hideGifts; setHideGifts(next); if (post?.user_id) await supabase.from("profiles").update({ hide_gift_counts: next }).eq("id", post.user_id); }} onSent={() => { setGiftsCount((c) => c + 1); if (fMatch) supabase.from("zuka_foundations").select("id,raised_amount,goal_amount").eq("id", fMatch[1]).single().then(({ data }) => { if (data) setFData(data); }).catch(() => {}); }} onClose={() => setGiftOpen(false)} />}</>); })()}
      {boostOpen && <BoostModal targetType="post" targetId={post.id} currentUserId={currentUserId} onClose={() => setBoostOpen(false)} />}
    </ZukaErrorBoundary>
    </article>
  );
}

      

export default React.memo(Post);
