import ZukaBadge from './ZukaBadge';
import React, { useState } from 'react';
import { Bookmark, MoreHorizontal, Trash2, Eye, ArrowLeft, FolderPlus, Plus } from 'lucide-react';
import { getSavedPosts, toggleSavePost } from './savedHelper';
import Post from './Post';

const COL_KEY = 'zuka_saved_collections';

export default function SavedItems({ currentUserId, onBack, onOpenUserProfile }) {
  const [items, setItems] = useState(() => getSavedPosts());
  const [section, setSection] = useState('items');
  const [filter, setFilter] = useState('all');
  const [activeCol, setActiveCol] = useState(null);
  const [collections, setCollections] = useState(() => {
    try { return JSON.parse(localStorage.getItem(COL_KEY) || '[]'); } catch { return []; }
  });
  const [menuId, setMenuId] = useState(null);
  const [colPickerItem, setColPickerItem] = useState(null);
  const [newColName, setNewColName] = useState('');
  const [showNewCol, setShowNewCol] = useState(false);
  const [viewingPost, setViewingPost] = useState(null);

  const saveCols = (next) => { setCollections(next); try { localStorage.setItem(COL_KEY, JSON.stringify(next)); } catch {} };
  const createCollection = (e) => {
    e.preventDefault();
    const name = newColName.trim();
    if (!name) return;
    saveCols([{ id: String(Date.now()), name, itemIds: colPickerItem ? [String(colPickerItem.id)] : [] }, ...collections]);
    setNewColName(''); setShowNewCol(false); setColPickerItem(null);
  };
  const assignToCollection = (colId, item) => {
    saveCols(collections.map((c) => c.id !== colId ? c : { ...c, itemIds: c.itemIds.includes(String(item.id)) ? c.itemIds : [String(item.id), ...c.itemIds] }));
    setColPickerItem(null);
  };
  const isReelItem = (p) => Boolean(p.video_url || (p.media_url && /\.(mp4|webm|mov)/i.test(p.media_url)));
  const filtered = items.filter((p) => activeCol ? activeCol.itemIds.includes(String(p.id)) : filter === 'reels' ? isReelItem(p) : filter === 'photos' ? Boolean(p.image_url) && !isReelItem(p) : filter === 'posts' ? !p.image_url && !isReelItem(p) : true);
  const handleUnsave = (post) => { toggleSavePost(post); setItems(getSavedPosts()); setMenuId(null); };

  if (viewingPost) {
    const vid = viewingPost.video_url || (isReelItem(viewingPost) ? viewingPost.media_url : '');
    return (
      <div style={{ backgroundColor: '#F0F2F5', minHeight: 'calc(100vh - 98px)', paddingBottom: '24px' }}>
        <div style={{ backgroundColor: '#FFFFFF', padding: '10px 14px', borderBottom: '1px solid #E4E6EB', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button type="button" onClick={() => setViewingPost(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#050505', display: 'flex' }}><ArrowLeft size={22} /></button>
          <strong style={{ fontSize: '17px', color: '#050505' }}>{vid ? 'Saved Reel' : 'Saved Post'}</strong>
        </div>
        {vid ? <video src={vid} controls autoPlay playsInline style={{ width: '100%', maxHeight: '72vh', backgroundColor: '#000' }} /> : <Post post={viewingPost} currentUserId={currentUserId} onOpenUserProfile={onOpenUserProfile} />}
      </div>
    );
  }
  return <div style={{ padding: 16 }}>Loading Saved...</div>;
}
