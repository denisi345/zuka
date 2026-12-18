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
  return <div style={{ padding: 16 }}>Loading Pages...</div>;
}
