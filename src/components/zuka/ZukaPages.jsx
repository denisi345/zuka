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
  return <div style={{ padding: 16 }}>Loading Pages...</div>;
}
