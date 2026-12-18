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

  return <div style={{ padding: 16 }}>Loading Groups...</div>;
}
