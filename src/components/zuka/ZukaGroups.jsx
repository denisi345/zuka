import ZukaBadge from './ZukaBadge';
import React, { useState, useEffect } from 'react';
import { Users, Plus, ArrowLeft, Globe, Lock, Check, Send, Heart, Share2, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const GROUPS_KEY = 'zuka_groups_data';
const loadGroups = () => { try { return JSON.parse(localStorage.getItem(GROUPS_KEY) || '[]'); } catch { return []; } };
const saveGroups = (list) => { try { localStorage.setItem(GROUPS_KEY, JSON.stringify(list)); } catch {} };

export default function ZukaGroups({ currentUser }) {
  const [groups, setGroups] = useState(() => loadGroups());
  const [subTab, setSubTab] = useState('your');
  const [groupTab, setGroupTab] = useState('discussion');
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [privacy, setPrivacy] = useState('Public');
  const [activeGroupId, setActiveGroupId] = useState(null);
  const [postText, setPostText] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const myId = String(currentUser?.id || 'guest');
  const myName = currentUser?.full_name || currentUser?.username || 'ZUKA Member';

  useEffect(() => {
    supabase.from('zuka_groups').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map((g) => ({ ...g, members: Array.isArray(g.members) ? g.members : [], posts: Array.isArray(g.posts) ? g.posts : [] }));
        setGroups(mapped); saveGroups(mapped);
      }
    });
  }, []);

  async function handleCreateGroup(e) {
    e.preventDefault();
    if (!name.trim()) return;
    const newGroup = { id: `grp-${Date.now()}`, name: name.trim(), description: desc.trim() || 'Community group on ZUKA', privacy, creator_id: currentUser?.id || null, members: [myId], posts: [] };
    const next = [newGroup, ...groups]; setGroups(next); saveGroups(next);
    setName(''); setDesc(''); setCreateOpen(false); setActiveGroupId(newGroup.id);
    await supabase.from('zuka_groups').insert(newGroup);
  }
  async function toggleJoin(groupId) {
    let updated = null;
    const next = groups.map((g) => { if (g.id !== groupId) return g; const isMember = g.members.includes(myId); updated = { ...g, members: isMember ? g.members.filter((id) => id !== myId) : [...g.members, myId] }; return updated; });
    setGroups(next); saveGroups(next);
    if (updated) await supabase.from('zuka_groups').update({ members: updated.members }).eq('id', groupId);
  }
  async function handleGroupPost(e) {
    e.preventDefault();
    if (!postText.trim() || !activeGroupId) return;
    let updated = null;
    const next = groups.map((g) => { if (g.id !== activeGroupId) return g; updated = { ...g, posts: [{ id: `gp-${Date.now()}`, author: myName, is_verified: Boolean(currentUser?.is_verified), content: postText.trim(), likes: [], time: 'Just now' }, ...g.posts] }; return updated; });
    setGroups(next); saveGroups(next); setPostText('');
    if (updated) await supabase.from('zuka_groups').update({ posts: updated.posts }).eq('id', activeGroupId);
  }
  async function togglePostLike(postId) {
    let updated = null;
    const next = groups.map((g) => { if (g.id !== activeGroupId) return g; updated = { ...g, posts: g.posts.map((p) => { if (p.id !== postId) return p; const likes = Array.isArray(p.likes) ? p.likes : []; return { ...p, likes: likes.includes(myId) ? likes.filter((x) => x !== myId) : [...likes, myId] }; }) }; return updated; });
    setGroups(next); saveGroups(next);
    if (updated) await supabase.from('zuka_groups').update({ posts: updated.posts }).eq('id', activeGroupId);
  }
  async function deleteGroup(groupId) {
    const next = groups.filter((g) => g.id !== groupId); setGroups(next); saveGroups(next); setActiveGroupId(null);
    await supabase.from('zuka_groups').delete().eq('id', groupId);
  }
  return <div style={{ padding: 16 }}>Loading Groups...</div>;
}
