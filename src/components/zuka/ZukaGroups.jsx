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

  return <div style={{ padding: 16 }}>Loading Groups...</div>;
}
