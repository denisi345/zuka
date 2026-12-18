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
  const activeGroup = groups.find((g) => g.id === activeGroupId);
  if (activeGroup) {
    const isMember = activeGroup.members.includes(myId), isOwner = String(activeGroup.creator_id || '') === myId;
    return (
      <div style={{ backgroundColor: '#F0F2F5', minHeight: 'calc(100vh - 98px)', paddingBottom: '28px' }}>
        <div style={{ height: '100px', background: 'linear-gradient(135deg, #1877F2 0%, #0D47A1 100%)', padding: '12px' }}>
          <button type="button" onClick={() => setActiveGroupId(null)} style={{ backgroundColor: 'rgba(255,255,255,0.92)', border: 'none', borderRadius: '20px', padding: '6px 12px', fontWeight: 700, fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}><ArrowLeft size={16} /> All Groups</button>
        </div>
        <div style={{ backgroundColor: '#FFFFFF', padding: '14px', borderBottom: '1px solid #E4E6EB' }}>
          <h2 style={{ margin: 0, fontSize: '21px', fontWeight: 800, color: '#050505' }}>{activeGroup.name}</h2>
          <div style={{ fontSize: '13px', color: '#65676B', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            {activeGroup.privacy === 'Private' ? <Lock size={14} /> : <Globe size={14} />}
            <span>{activeGroup.privacy} group • {activeGroup.members.length} {activeGroup.members.length === 1 ? 'member' : 'members'}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <button type="button" onClick={() => toggleJoin(activeGroup.id)} style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: 'none', backgroundColor: isMember ? '#E4E6EB' : '#1877F2', color: isMember ? '#050505' : '#FFFFFF', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>{isMember ? '✓ Joined' : '+ Join Group'}</button>
            <button type="button" onClick={() => { try { navigator.clipboard?.writeText(window.location.href); } catch {} setCopiedInvite(true); setTimeout(() => setCopiedInvite(false), 2000); }} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#E7F3FF', color: '#1877F2', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}><Share2 size={15} /> {copiedInvite ? 'Copied!' : 'Invite'}</button>
            {isOwner && <button type="button" onClick={() => deleteGroup(activeGroup.id)} style={{ padding: '8px 10px', borderRadius: '8px', border: 'none', backgroundColor: '#FFEBEE', color: '#D32F2F', cursor: 'pointer' }}><Trash2 size={16} /></button>}
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #F0F2F5' }}>
            {['discussion', 'members', 'about'].map((t) => (<button key={t} type="button" onClick={() => setGroupTab(t)} style={{ padding: '6px 14px', borderRadius: '18px', border: 'none', backgroundColor: groupTab === t ? '#E7F3FF' : '#F0F2F5', color: groupTab === t ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', textTransform: 'capitalize', cursor: 'pointer' }}>{t}</button>))}
          </div>
        </div>
        {groupTab === 'about' ? (
          <div style={{ backgroundColor: '#FFFFFF', marginTop: '8px', padding: '14px' }}><strong>About this group</strong><p style={{ fontSize: '14px', marginTop: '6px' }}>{activeGroup.description}</p><div style={{ fontSize: '13px', color: '#65676B' }}>Privacy: {activeGroup.privacy} • Members: {activeGroup.members.length}</div></div>
        ) : groupTab === 'members' ? (
          <div style={{ backgroundColor: '#FFFFFF', marginTop: '8px', padding: '14px' }}><strong>Members ({activeGroup.members.length})</strong>{activeGroup.members.map((m, i) => (<div key={m + i} style={{ padding: '8px 0', borderBottom: '1px solid #F0F2F5', fontSize: '14px' }}>{m === myId ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>{myName} (You){currentUser?.is_verified && <ZukaBadge size={13} />}</span> : 'Member #' + (i + 1)}</div>))}</div>
        ) : (
          <>
            {isMember && (
              <form onSubmit={handleGroupPost} style={{ backgroundColor: '#FFFFFF', padding: '12px', marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input type="text" value={postText} onChange={(e) => setPostText(e.target.value)} placeholder={'Write something in ' + activeGroup.name + '...'} style={{ flex: 1, padding: '9px 14px', borderRadius: '20px', border: '1px solid #CED0D4', fontSize: '14px' }} />
                  <input ref={fileRef} type="file" accept="image/*" onChange={(e) => setPostFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
                  <button type="button" onClick={() => fileRef.current?.click()} style={{ backgroundColor: '#F0F2F5', color: '#45BD62', border: 'none', borderRadius: '50%', width: '38px', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><ImageIcon size={18} /></button>
                  <button type="submit" disabled={posting} style={{ backgroundColor: '#1877F2', color: '#FFFFFF', border: 'none', borderRadius: '50%', width: '38px', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Send size={16} /></button>
                </div>
                {postFile && <div style={{ fontSize: '12px', color: '#1877F2', fontWeight: 600 }}>📷 {postFile.name} <button type="button" onClick={() => setPostFile(null)} style={{ border: 'none', background: 'none', color: '#D32F2F', cursor: 'pointer' }}>✕</button></div>}
              </form>
            )}
            {groupPosts.length === 0 ? <div style={{ backgroundColor: '#FFFFFF', marginTop: '8px', padding: '28px 16px', textAlign: 'center', color: '#65676B', fontSize: '14px' }}>No posts yet. Start the first discussion!</div> : groupPosts.map((p) => (<Post key={p.id} post={p} currentUserId={currentUser?.id} onDeletePost={(id) => setGroupPosts((prev) => prev.filter((x) => x.id !== id))} />))}
          </>
        )}
      </div>
    );
  }
  const shown = subTab === 'your' ? groups.filter((g) => g.members.includes(myId)) : groups;
  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 98px)', paddingBottom: '28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderBottom: '1px solid #E4E6EB' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" onClick={() => setSubTab('your')} style={{ padding: '7px 14px', borderRadius: '18px', border: 'none', backgroundColor: subTab === 'your' ? '#E7F3FF' : '#F0F2F5', color: subTab === 'your' ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>Your groups</button>
          <button type="button" onClick={() => setSubTab('discover')} style={{ padding: '7px 14px', borderRadius: '18px', border: 'none', backgroundColor: subTab === 'discover' ? '#E7F3FF' : '#F0F2F5', color: subTab === 'discover' ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>Discover</button>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} style={{ backgroundColor: '#E7F3FF', color: '#1877F2', border: 'none', borderRadius: '18px', padding: '7px 14px', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}><Plus size={16} /> Create</button>
      </div>
      {shown.length === 0 ? <div style={{ textAlign: 'center', padding: '44px 20px', color: '#65676B' }}><Users size={42} color="#B0B3B8" style={{ marginBottom: '10px' }} /><div style={{ fontWeight: 700, fontSize: '16px', color: '#050505', marginBottom: '4px' }}>No groups yet</div><div style={{ fontSize: '13px' }}>Tap + Create to start a community group on ZUKA.</div></div> : shown.map((g) => {
        const joined = g.members.includes(myId);
        return (<div key={g.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '12px 14px', borderBottom: '1px solid #F0F2F5' }}><div onClick={() => setActiveGroupId(g.id)} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}><div style={{ fontWeight: 700, fontSize: '15px', color: '#050505' }}>{g.name}</div><div style={{ fontSize: '12px', color: '#65676B', marginTop: '2px' }}>{g.privacy} • {g.members.length} {g.members.length === 1 ? 'member' : 'members'}</div></div><button type="button" onClick={() => toggleJoin(g.id)} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', backgroundColor: joined ? '#E4E6EB' : '#1877F2', color: joined ? '#050505' : '#FFFFFF', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>{joined ? <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Check size={14} /> Joined</span> : 'Join'}</button></div>);
      })}
      {createOpen && (<div onClick={() => setCreateOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 1200, backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}><form onSubmit={handleCreateGroup} onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: '420px', borderRadius: '14px', padding: '16px' }}><h3 style={{ margin: '0 0 12px', fontSize: '18px', fontWeight: 800 }}>Create a Group</h3><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Group name" required style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #CCD0D5', marginBottom: '10px', fontSize: '14px' }} /><textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe what this group is about..." rows={3} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #CCD0D5', marginBottom: '10px', fontSize: '14px' }} /><select value={privacy} onChange={(e) => setPrivacy(e.target.value)} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #CCD0D5', marginBottom: '12px', fontSize: '14px' }}><option value="Public">Public Group</option><option value="Private">Private Group</option></select><div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}><button type="button" onClick={() => setCreateOpen(false)} style={{ padding: '9px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#F0F2F5', fontWeight: 700, cursor: 'pointer' }}>Cancel</button><button type="submit" style={{ padding: '9px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#1877F2', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>Create</button></div></form></div>)}
    </div>
  );
}
