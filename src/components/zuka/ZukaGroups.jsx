import ZukaBadge from './ZukaBadge';
import Post from './Post';
import { uploadToR2 } from '../../lib/r2Upload';
import React, { useState, useEffect, useRef } from 'react';
import { Users, Plus, ArrowLeft, Globe, Lock, Check, Send, Share2, Trash2, Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const GROUPS_KEY = 'zuka_groups_data';
const loadGroups = () => { try { return JSON.parse(localStorage.getItem(GROUPS_KEY) || '[]'); } catch { return []; } };
const saveGroups = (list) => { try { localStorage.setItem(GROUPS_KEY, JSON.stringify(list)); } catch {} };

export default function ZukaGroups({ currentUser }) {
  const [groups, setGroups] = useState(() => loadGroups());
  const [groupPosts, setGroupPosts] = useState([]);
  const [subTab, setSubTab] = useState('your');
  const [groupTab, setGroupTab] = useState('discussion');
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [privacy, setPrivacy] = useState('Public');
  const [activeGroupId, setActiveGroupId] = useState(null);
  const [postText, setPostText] = useState('');
  const [postFile, setPostFile] = useState(null);
  const [posting, setPosting] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const fileRef = useRef(null);
  const myId = String(currentUser?.id || 'guest');
  const myName = currentUser?.full_name || currentUser?.username || 'ZUKA Member';

  useEffect(() => {
    supabase.from('zuka_groups').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map((g) => ({ ...g, members: Array.isArray(g.members) ? g.members : [] }));
        setGroups(mapped); saveGroups(mapped);
      }
    });
  }, []);

  useEffect(() => {
    if (!activeGroupId) { setGroupPosts([]); return; }
    supabase.from('posts').select('*').ilike('content', '%[zuka_group:' + activeGroupId + ']%').order('created_at', { ascending: false }).then(({ data }) => {
      if (Array.isArray(data)) setGroupPosts(data);
    });
  }, [activeGroupId]);

  async function handleCreateGroup(e) {
    e.preventDefault();
    if (!name.trim()) return;
    const newGroup = { id: 'grp-' + Date.now(), name: name.trim(), description: desc.trim() || 'Community group on ZUKA', privacy, creator_id: currentUser?.id || null, members: [myId], posts: [] };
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
    if ((!postText.trim() && !postFile) || !activeGroupId || posting) return;
    setPosting(true);
    try {
      let mediaUrl = null;
      if (postFile) mediaUrl = await uploadToR2(postFile, 'groups');
      const tagged = (postText.trim() || '') + '\n[zuka_group:' + activeGroupId + ']';
      const row = { user_id: currentUser?.id || null, author_name: myName, avatar_url: currentUser?.avatar_url || null, is_verified: Boolean(currentUser?.is_verified), content: tagged, image_url: mediaUrl };
      const { data } = await supabase.from('posts').insert(row).select('*').single();
      setGroupPosts((prev) => [data || { ...row, id: 'gp-' + Date.now(), created_at: new Date().toISOString() }, ...prev]);
      setPostText(''); setPostFile(null);
    } finally { setPosting(false); }
  }
  async function deleteGroup(groupId) {
    const next = groups.filter((g) => g.id !== groupId); setGroups(next); saveGroups(next); setActiveGroupId(null);
    await supabase.from('zuka_groups').delete().eq('id', groupId);
  }
  return <div style={{ padding: 16 }}>Loading Groups...</div>;
}
