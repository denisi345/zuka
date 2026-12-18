import ZukaBadge from './ZukaBadge';
import React, { useState, useEffect } from 'react';
import { Flag, Plus, ArrowLeft, Check, BarChart2, Phone, Send, Heart, Share2, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const PAGES_KEY = 'zuka_pages_data';
const loadPages = () => { try { return JSON.parse(localStorage.getItem(PAGES_KEY) || '[]'); } catch { return []; } };
const savePages = (list) => { try { localStorage.setItem(PAGES_KEY, JSON.stringify(list)); } catch {} };

export default function ZukaPages({ currentUser }) {
  const [pages, setPages] = useState(() => loadPages());
  const [subTab, setSubTab] = useState('your');
  const [pageTab, setPageTab] = useState('posts');
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Business & Brand');
  const [bio, setBio] = useState('');
  const [contact, setContact] = useState('');
  const [activePageId, setActivePageId] = useState(null);
  const [postText, setPostText] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const myId = String(currentUser?.id || 'guest');

  useEffect(() => {
    supabase.from('zuka_pages').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map((p) => ({ ...p, ownerId: p.owner_id, followers: Array.isArray(p.followers) ? p.followers : [], posts: Array.isArray(p.posts) ? p.posts : [] }));
        setPages(mapped); savePages(mapped);
      }
    });
  }, []);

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
    if (!postText.trim() || !activePageId) return;
    let updated = null;
    const next = pages.map((p) => { if (p.id !== activePageId) return p; updated = { ...p, reach: (p.reach || 120) + 45, posts: [{ id: 'pp-' + Date.now(), content: postText.trim(), likes: [], time: 'Just now' }, ...p.posts] }; return updated; });
    setPages(next); savePages(next); setPostText('');
    if (updated) await supabase.from('zuka_pages').update({ reach: updated.reach, posts: updated.posts }).eq('id', activePageId);
  }
  async function togglePagePostLike(postId) {
    let updated = null;
    const next = pages.map((p) => { if (p.id !== activePageId) return p; updated = { ...p, posts: p.posts.map((item) => { if (item.id !== postId) return item; const likes = Array.isArray(item.likes) ? item.likes : []; return { ...item, likes: likes.includes(myId) ? likes.filter((x) => x !== myId) : [...likes, myId] }; }) }; return updated; });
    setPages(next); savePages(next);
    if (updated) await supabase.from('zuka_pages').update({ posts: updated.posts }).eq('id', activePageId);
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
              <div style={{ backgroundColor: '#F0F2F5', padding: '10px', borderRadius: '8px' }}><div style={{ fontWeight: 800, fontSize: '16px' }}>{activePage.posts.length}</div><div style={{ fontSize: '11px', color: '#65676B' }}>Posts</div></div>
            </div>
          </div>
        ) : (
          <>
            {isOwner && (<form onSubmit={handlePagePost} style={{ backgroundColor: '#FFFFFF', padding: '12px', marginTop: '8px', display: 'flex', gap: '8px' }}><input type="text" value={postText} onChange={(e) => setPostText(e.target.value)} placeholder={'Post an update as ' + activePage.name + '...'} style={{ flex: 1, padding: '9px 14px', borderRadius: '20px', border: '1px solid #CED0D4', fontSize: '14px' }} /><button type="submit" style={{ backgroundColor: '#1877F2', color: '#FFFFFF', border: 'none', borderRadius: '50%', width: '38px', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Send size={16} /></button></form>)}
            {activePage.posts.length === 0 ? <div style={{ backgroundColor: '#FFFFFF', marginTop: '8px', padding: '28px 16px', textAlign: 'center', color: '#65676B', fontSize: '14px' }}>No page updates yet.</div> : activePage.posts.map((p) => { const likes = Array.isArray(p.likes) ? p.likes : [], liked = likes.includes(myId); return (<div key={p.id} style={{ backgroundColor: '#FFFFFF', marginTop: '8px', padding: '12px 14px' }}><div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700, fontSize: '14px' }}><span>{activePage.name}</span>{(activePage.is_verified || (isOwner && currentUser?.is_verified)) && <ZukaBadge size={13} />}</div><div style={{ fontSize: '11px', color: '#65676B', marginBottom: '6px' }}>{p.time}</div><div style={{ fontSize: '15px', lineHeight: '1.4' }}>{p.content}</div><button type="button" onClick={() => togglePagePostLike(p.id)} style={{ marginTop: '8px', border: 'none', background: 'none', color: liked ? '#1877F2' : '#65676B', fontWeight: 700, fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer', padding: 0 }}><Heart size={15} fill={liked ? '#1877F2' : 'none'} /> Like {likes.length > 0 ? '(' + likes.length + ')' : ''}</button></div>); })}
          </>
        )}
      </div>
    );
  }
  return <div style={{ padding: 16 }}>Loading Pages...</div>;
}
