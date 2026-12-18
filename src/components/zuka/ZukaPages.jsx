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

  return <div style={{ padding: 16 }}>Loading Pages...</div>;
}
