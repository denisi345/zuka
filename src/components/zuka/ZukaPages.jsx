import ZukaBadge from './ZukaBadge';
import Post from './Post';
import { uploadToR2 } from '../../lib/r2Upload';
import React, { useState, useEffect, useRef } from 'react';
import { Flag, Plus, ArrowLeft, Check, BarChart2, Phone, Send, Share2, Trash2, Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const PAGES_KEY = 'zuka_pages_data';
const loadPages = () => { try { return JSON.parse(localStorage.getItem(PAGES_KEY) || '[]'); } catch { return []; } };
const savePages = (list) => { try { localStorage.setItem(PAGES_KEY, JSON.stringify(list)); } catch {} };

export default function ZukaPages({ currentUser }) {
  const [pages, setPages] = useState(() => loadPages());
  const [pagePosts, setPagePosts] = useState([]);
  const [subTab, setSubTab] = useState('your');
  const [pageTab, setPageTab] = useState('posts');
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Business & Brand');
  const [bio, setBio] = useState('');
  const [contact, setContact] = useState('');
  const [activePageId, setActivePageId] = useState(null);
  const [postText, setPostText] = useState('');
  const [postFile, setPostFile] = useState(null);
  const [posting, setPosting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const fileRef = useRef(null);
  const myId = String(currentUser?.id || 'guest');

  useEffect(() => {
    supabase.from('zuka_pages').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map((p) => ({ ...p, ownerId: p.owner_id, followers: Array.isArray(p.followers) ? p.followers : [] }));
        setPages(mapped); savePages(mapped);
      }
    });
  }, []);

  useEffect(() => {
    if (!activePageId) { setPagePosts([]); return; }
    supabase.from('posts').select('*').ilike('content', '%[zuka_page:' + activePageId + ']%').order('created_at', { ascending: false }).then(({ data }) => {
      if (Array.isArray(data)) setPagePosts(data);
    });
  }, [activePageId]);

  async function handleCreatePage(e) {
    e.preventDefault();
    if (!name.trim()) return;
    const newPage = { id: 'pg-' + Date.now(), owner_id: currentUser?.id || null, ownerId: myId, is_verified: Boolean(currentUser?.is_verified), name: name.trim(), category, bio: bio.trim(), contact: contact.trim(), followers: [myId], reach: 120, posts: [] };
    const next = [newPage, ...pages]; setPages(next); savePages(next);
    setName(''); setBio(''); setContact(''); setCreateOpen(false); setActivePageId(newPage.id);
    const { ownerId, ...dbRow } = newPage;
    await supabase.from('zuka_pages').insert(dbRow);
  }
  async function toggleFollow(pageId) {
    let updated = null;
    const next = pages.map((p) => { if (p.id !== pageId) return p; const following = p.followers.includes(myId); updated = { ...p, followers: following ? p.followers.filter((id) => id !== myId) : [...p.followers, myId], reach: (p.reach || 120) + (following ? 0 : 15) }; return updated; });
    setPages(next); savePages(next);
    if (updated) await supabase.from('zuka_pages').update({ followers: updated.followers, reach: updated.reach }).eq('id', pageId);
  }
  async function handlePagePost(e) {
    e.preventDefault();
    const pg = pages.find((x) => x.id === activePageId);
    if ((!postText.trim() && !postFile) || !pg || posting) return;
    setPosting(true);
    try {
      let mediaUrl = null;
      if (postFile) mediaUrl = await uploadToR2(postFile, 'pages');
      const tagged = (postText.trim() || '') + '\n[zuka_page:' + activePageId + ']';
      const row = { user_id: currentUser?.id || null, author_name: pg.name, avatar_url: currentUser?.avatar_url || null, is_verified: Boolean(pg.is_verified || currentUser?.is_verified), content: tagged, image_url: mediaUrl };
      const { data } = await supabase.from('posts').insert(row).select('*').single();
      setPagePosts((prev) => [data || { ...row, id: 'pp-' + Date.now(), created_at: new Date().toISOString() }, ...prev]);
      const nextReach = (pg.reach || 120) + 45;
      setPages((prev) => prev.map((x) => x.id === activePageId ? { ...x, reach: nextReach } : x));
      setPostText(''); setPostFile(null);
      await supabase.from('zuka_pages').update({ reach: nextReach }).eq('id', activePageId);
    } finally { setPosting(false); }
  }
  async function deletePage(pageId) {
    const next = pages.filter((p) => p.id !== pageId); setPages(next); savePages(next); setActivePageId(null);
    await supabase.from('zuka_pages').delete().eq('id', pageId);
  }
  const activePage = pages.find((p) => p.id === activePageId);
  if (activePage) {
    const isOwner = String(activePage.ownerId || activePage.owner_id || '') === myId, isFollowing = activePage.followers.includes(myId);
    return (
      <div style={{ backgroundColor: '#F0F2F5', minHeight: 'calc(100vh - 98px)', paddingBottom: '28px' }}>
        <div style={{ height: '100px', background: 'linear-gradient(135deg, #1877F2 0%, #0D47A1 100%)', padding: '12px' }}>
          <button type="button" onClick={() => setActivePageId(null)} style={{ backgroundColor: 'rgba(255,255,255,0.92)', border: 'none', borderRadius: '20px', padding: '6px 12px', fontWeight: 700, fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}><ArrowLeft size={16} /> All Pages</button>
        </div>
        <div style={{ backgroundColor: '#FFFFFF', padding: '14px', borderBottom: '1px solid #E4E6EB' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><h2 style={{ margin: 0, fontSize: '21px', fontWeight: 800, color: '#050505' }}>{activePage.name}</h2>{(activePage.is_verified || (isOwner && currentUser?.is_verified)) && <ZukaBadge size={16} />}</div>
          <div style={{ fontSize: '13px', color: '#65676B', marginTop: '3px' }}>{activePage.category} • {activePage.followers.length} followers</div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <button type="button" onClick={() => toggleFollow(activePage.id)} style={{ flex: 1, padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: isFollowing ? '#E4E6EB' : '#1877F2', color: isFollowing ? '#050505' : '#FFFFFF', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>{isFollowing ? '✓ Following' : '+ Follow'}</button>
            {activePage.contact && <a href={'tel:' + activePage.contact.replace(/\s+/g, '')} style={{ padding: '8px 14px', borderRadius: '8px', backgroundColor: '#E7F3FF', color: '#1877F2', fontWeight: 700, fontSize: '13px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}><Phone size={15} /> Call</a>}
            <button type="button" onClick={() => { try { navigator.clipboard?.writeText(window.location.href); } catch {} setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2000); }} style={{ padding: '8px 12px', borderRadius: '8px', border: 'none', backgroundColor: '#F0F2F5', color: '#050505', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}><Share2 size={15} /> {copiedLink ? 'Copied!' : 'Share'}</button>
            {isOwner && <button type="button" onClick={() => deletePage(activePage.id)} style={{ padding: '8px 10px', borderRadius: '8px', border: 'none', backgroundColor: '#FFEBEE', color: '#D32F2F', cursor: 'pointer' }}><Trash2 size={16} /></button>}
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #F0F2F5' }}>
            {['posts', 'insights', 'about'].map((t) => (<button key={t} type="button" onClick={() => setPageTab(t)} style={{ padding: '6px 14px', borderRadius: '18px', border: 'none', backgroundColor: pageTab === t ? '#E7F3FF' : '#F0F2F5', color: pageTab === t ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', textTransform: 'capitalize', cursor: 'pointer' }}>{t}</button>))}
          </div>
        </div>
        {pageTab === 'about' ? (
          <div style={{ backgroundColor: '#FFFFFF', marginTop: '8px', padding: '14px' }}><strong>About {activePage.name}</strong><p style={{ fontSize: '14px', marginTop: '6px' }}>{activePage.bio || 'Official Page on ZUKA.'}</p>{activePage.contact && <div style={{ fontSize: '13px', color: '#1877F2', fontWeight: 600 }}><Phone size={14} style={{ verticalAlign: 'middle' }} /> {activePage.contact}</div>}</div>
        ) : pageTab === 'insights' ? (
          <div style={{ backgroundColor: '#FFFFFF', marginTop: '8px', padding: '14px' }}>
            <div style={{ fontWeight: 800, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}><BarChart2 size={18} color="#1877F2" /> Page Insights</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center' }}>
              <div style={{ backgroundColor: '#F0F2F5', padding: '10px', borderRadius: '8px' }}><div style={{ fontWeight: 800, fontSize: '16px' }}>{activePage.followers.length}</div><div style={{ fontSize: '11px', color: '#65676B' }}>Followers</div></div>
              <div style={{ backgroundColor: '#F0F2F5', padding: '10px', borderRadius: '8px' }}><div style={{ fontWeight: 800, fontSize: '16px' }}>{activePage.reach || 120}</div><div style={{ fontSize: '11px', color: '#65676B' }}>Post Reach</div></div>
              <div style={{ backgroundColor: '#F0F2F5', padding: '10px', borderRadius: '8px' }}><div style={{ fontWeight: 800, fontSize: '16px' }}>{pagePosts.length}</div><div style={{ fontSize: '11px', color: '#65676B' }}>Posts</div></div>
            </div>
          </div>
        ) : (
          <>
            {isOwner && (
              <form onSubmit={handlePagePost} style={{ backgroundColor: '#FFFFFF', padding: '12px', marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input type="text" value={postText} onChange={(e) => setPostText(e.target.value)} placeholder={'Post an update as ' + activePage.name + '...'} style={{ flex: 1, padding: '9px 14px', borderRadius: '20px', border: '1px solid #CED0D4', fontSize: '14px' }} />
                  <input ref={fileRef} type="file" accept="image/*" onChange={(e) => setPostFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
                  <button type="button" onClick={() => fileRef.current?.click()} style={{ backgroundColor: '#F0F2F5', color: '#45BD62', border: 'none', borderRadius: '50%', width: '38px', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><ImageIcon size={18} /></button>
                  <button type="submit" disabled={posting} style={{ backgroundColor: '#1877F2', color: '#FFFFFF', border: 'none', borderRadius: '50%', width: '38px', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Send size={16} /></button>
                </div>
                {postFile && <div style={{ fontSize: '12px', color: '#1877F2', fontWeight: 600 }}>📷 {postFile.name} <button type="button" onClick={() => setPostFile(null)} style={{ border: 'none', background: 'none', color: '#D32F2F', cursor: 'pointer' }}>✕</button></div>}
              </form>
            )}
            {pagePosts.length === 0 ? <div style={{ backgroundColor: '#FFFFFF', marginTop: '8px', padding: '28px 16px', textAlign: 'center', color: '#65676B', fontSize: '14px' }}>No page updates yet.</div> : pagePosts.map((p) => (<Post key={p.id} post={p} currentUserId={currentUser?.id} onDeletePost={(id) => setPagePosts((prev) => prev.filter((x) => x.id !== id))} />))}
          </>
        )}
      </div>
    );
  }
  const shown = subTab === 'your' ? pages.filter((p) => String(p.ownerId || p.owner_id || '') === myId || p.followers.includes(myId)) : pages;
  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 98px)', paddingBottom: '28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderBottom: '1px solid #E4E6EB' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" onClick={() => setSubTab('your')} style={{ padding: '7px 14px', borderRadius: '18px', border: 'none', backgroundColor: subTab === 'your' ? '#E7F3FF' : '#F0F2F5', color: subTab === 'your' ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>Your Pages</button>
          <button type="button" onClick={() => setSubTab('discover')} style={{ padding: '7px 14px', borderRadius: '18px', border: 'none', backgroundColor: subTab === 'discover' ? '#E7F3FF' : '#F0F2F5', color: subTab === 'discover' ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>Discover</button>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} style={{ backgroundColor: '#E7F3FF', color: '#1877F2', border: 'none', borderRadius: '18px', padding: '7px 14px', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}><Plus size={16} /> Create</button>
      </div>
      {shown.length === 0 ? <div style={{ textAlign: 'center', padding: '44px 20px', color: '#65676B' }}><Flag size={42} color="#B0B3B8" style={{ marginBottom: '10px' }} /><div style={{ fontWeight: 700, fontSize: '16px', color: '#050505', marginBottom: '4px' }}>No Pages yet</div><div style={{ fontSize: '13px' }}>Tap + Create to launch a business, brand, or creator Page on ZUKA.</div></div> : shown.map((p) => {
        const following = p.followers.includes(myId);
        return (<div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '12px 14px', borderBottom: '1px solid #F0F2F5' }}><div onClick={() => setActivePageId(p.id)} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}><div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700, fontSize: '15px', color: '#050505' }}><span>{p.name}</span>{p.is_verified && <ZukaBadge size={13} />}</div><div style={{ fontSize: '12px', color: '#65676B', marginTop: '2px' }}>{p.category} • {p.followers.length} followers</div></div><button type="button" onClick={() => toggleFollow(p.id)} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', backgroundColor: following ? '#E4E6EB' : '#1877F2', color: following ? '#050505' : '#FFFFFF', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>{following ? <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Check size={14} /> Following</span> : 'Follow'}</button></div>);
      })}
      {createOpen && (<div onClick={() => setCreateOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 1200, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}><form onSubmit={handleCreatePage} onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', padding: '16px', width: '100%', maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '10px' }}><strong style={{ fontSize: '17px', color: '#050505' }}>Create a Page</strong><input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Page name (e.g. Business or Brand)" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '14px' }} /><select value={category} onChange={(e) => setCategory(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '14px' }}><option value="Business & Brand">Business & Brand</option><option value="Artist & Public Figure">Artist & Public Figure</option><option value="Community & Organization">Community & Organization</option><option value="Shop & Retail">Shop & Retail</option></select><textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Describe your Page..." style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '14px' }} /><input type="text" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Phone or WhatsApp contact (optional)" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '14px' }} /><div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}><button type="button" onClick={() => setCreateOpen(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#E4E6EB', fontWeight: 700, cursor: 'pointer' }}>Cancel</button><button type="submit" style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#1877F2', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>Create Page</button></div></form></div>)}
    </div>
  );
}
