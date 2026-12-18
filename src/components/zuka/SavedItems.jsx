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
  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 98px)', paddingBottom: '28px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid #E4E6EB' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" onClick={() => { setSection('items'); setActiveCol(null); }} style={{ padding: '7px 14px', borderRadius: '18px', border: 'none', backgroundColor: section === 'items' && !activeCol ? '#E7F3FF' : '#F0F2F5', color: section === 'items' && !activeCol ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>Saved Items ({items.length})</button>
          <button type="button" onClick={() => { setSection('collections'); setActiveCol(null); }} style={{ padding: '7px 14px', borderRadius: '18px', border: 'none', backgroundColor: section === 'collections' || activeCol ? '#E7F3FF' : '#F0F2F5', color: section === 'collections' || activeCol ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>Collections ({collections.length})</button>
        </div>
        <button type="button" onClick={() => setShowNewCol(true)} style={{ width: '34px', height: '34px', borderRadius: '50%', border: 'none', backgroundColor: '#F0F2F5', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Plus size={19} /></button>
      </div>
      {section === 'collections' && !activeCol ? (
        <div style={{ padding: '14px' }}>
          {collections.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px 16px', color: '#65676B' }}>
              <FolderPlus size={38} color="#B0B3B8" style={{ marginBottom: '8px' }} />
              <div style={{ fontWeight: 700, color: '#050505', marginBottom: '8px' }}>No collections yet</div>
              <button type="button" onClick={() => setShowNewCol(true)} style={{ backgroundColor: '#1877F2', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>+ Create Collection</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              {collections.map((c) => (<div key={c.id} onClick={() => setActiveCol(c)} style={{ border: '1px solid #E4E6EB', borderRadius: '12px', padding: '14px', cursor: 'pointer', backgroundColor: '#F7F8FA' }}><div style={{ fontWeight: 700 }}>{c.name}</div><div style={{ fontSize: '12px', color: '#65676B' }}>{c.itemIds.length} items</div></div>))}
            </div>
          )}
        </div>
      ) : (
        <>
          {activeCol ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: '#F0F2F5' }}><button type="button" onClick={() => setActiveCol(null)} style={{ border: 'none', background: 'none', fontWeight: 700, color: '#1877F2', cursor: 'pointer' }}>← All Collections</button><strong>• {activeCol.name}</strong></div>
          ) : (
            <div style={{ display: 'flex', gap: '8px', padding: '10px 14px', borderBottom: '1px solid #E4E6EB', overflowX: 'auto' }}>
              {[{ id: 'all', label: 'All types' }, { id: 'reels', label: 'Reels' }, { id: 'photos', label: 'Photos' }, { id: 'posts', label: 'Posts' }].map((t) => (<button key={t.id} type="button" onClick={() => setFilter(t.id)} style={{ padding: '6px 13px', borderRadius: '18px', border: 'none', backgroundColor: filter === t.id ? '#E7F3FF' : '#F0F2F5', color: filter === t.id ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}>{t.label}</button>))}
            </div>
          )}
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 20px', color: '#65676B' }}><Bookmark size={42} color="#B0B3B8" /><div style={{ fontWeight: 700, color: '#050505', marginTop: '8px' }}>No saved items yet</div></div>
          ) : (
            <div>
              <div style={{ padding: '10px 14px 4px', fontWeight: 700, fontSize: '15px' }}>Most Recent</div>
              {filtered.map((item) => {
                const isReel = isReelItem(item), vid = item.video_url || (isReel ? item.media_url : ''), txt = String(item.content || '').replace(/\n?\[zuka_audio:[^\]]+\]/g, '').trim();
                return (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', borderBottom: '1px solid #F0F2F5' }}>
                    <div onClick={() => setViewingPost(item)} style={{ width: '76px', height: '76px', borderRadius: '10px', backgroundColor: '#18191A', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, cursor: 'pointer' }}>
                      {item.image_url ? <img src={item.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : vid ? <video src={vid} muted playsInline preload="metadata" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Bookmark size={28} color="#1877F2" />}
                    </div>
                    <div onClick={() => setViewingPost(item)} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}>
                      <div style={{ fontWeight: 700, fontSize: '15px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{txt || `${item.author_name || 'ZUKA'}'s ${isReel ? 'Video' : 'post'}`}</div>
                      <div style={{ fontSize: '12px', color: '#65676B', marginTop: '3px' }}>{isReel ? 'Reels' : 'Post'} • {item.author_name || 'ZUKA Feed'}<ZukaBadge userId={item.user_id} verified={Boolean(item.author_verified)} size={12} /></div>
                    </div>
                    <button type="button" onClick={() => setMenuId(item)} style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'none', border: 'none', color: '#65676B', cursor: 'pointer' }}><MoreHorizontal size={20} /></button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
      {menuId && (
        <div onClick={() => setMenuId(null)} style={{ position: 'fixed', inset: 0, zIndex: 1200, backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: '680px', borderTopLeftRadius: '16px', borderTopRightRadius: '16px', padding: '12px 14px 22px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button type="button" onClick={() => { setColPickerItem(menuId); setMenuId(null); }} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#F0F2F5', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}><FolderPlus size={19} /> Add to Collection</button>
            <button type="button" onClick={() => handleUnsave(menuId)} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#FFEBEE', color: '#D32F2F', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}><Trash2 size={19} /> Unsave</button>
            <button type="button" onClick={() => { setViewingPost(menuId); setMenuId(null); }} style={{ padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#F0F2F5', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}><Eye size={19} /> {isReelItem(menuId) ? 'View Reel' : 'View Post'}</button>
          </div>
        </div>
      )}
      {(colPickerItem || showNewCol) && (
        <div onClick={() => { setColPickerItem(null); setShowNewCol(false); }} style={{ position: 'fixed', inset: 0, zIndex: 1250, backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: '400px', borderRadius: '14px', padding: '16px' }}>
            <div style={{ fontWeight: 700, fontSize: '16px', marginBottom: '10px' }}>{colPickerItem ? 'Add to Collection' : 'New Collection'}</div>
            {colPickerItem && collections.map((c) => (<button key={c.id} type="button" onClick={() => assignToCollection(c.id, colPickerItem)} style={{ width: '100%', textAlign: 'left', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E4E6EB', background: '#fff', fontWeight: 600, marginBottom: '6px', cursor: 'pointer' }}>{c.name} ({c.itemIds.length})</button>))}
            <form onSubmit={createCollection} style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
              <input value={newColName} onChange={(e) => setNewColName(e.target.value)} placeholder="Collection name" style={{ flex: 1, padding: '9px 11px', borderRadius: '8px', border: '1px solid #CCD0D5' }} />
              <button type="submit" style={{ backgroundColor: '#1877F2', color: '#fff', border: 'none', borderRadius: '8px', padding: '9px 14px', fontWeight: 700, cursor: 'pointer' }}>Save</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
