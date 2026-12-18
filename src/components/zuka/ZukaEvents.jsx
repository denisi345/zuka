import ZukaBadge from './ZukaBadge';
import React, { useState, useEffect } from 'react';
import { Calendar, Plus, MapPin, Star, Check, Share2, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const EVENTS_KEY = 'zuka_events_data';
const loadEvents = () => { try { return JSON.parse(localStorage.getItem(EVENTS_KEY) || '[]'); } catch { return []; } };
const saveEvents = (list) => { try { localStorage.setItem(EVENTS_KEY, JSON.stringify(list)); } catch {} };

export default function ZukaEvents({ currentUser }) {
  const [events, setEvents] = useState(() => loadEvents());
  const [subTab, setSubTab] = useState('upcoming');
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [venue, setVenue] = useState('');
  const [details, setDetails] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const myId = String(currentUser?.id || 'guest');
  const myName = currentUser?.full_name || currentUser?.username || 'ZUKA Member';

  useEffect(() => {
    supabase.from('zuka_events').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map((ev) => ({ ...ev, dateTime: ev.date_time, hostName: ev.host_name, hostVerified: Boolean(ev.host_verified), interested: Array.isArray(ev.interested) ? ev.interested : [], going: Array.isArray(ev.going) ? ev.going : [] }));
        setEvents(mapped); saveEvents(mapped);
      }
    });
  }, []);

  async function handleCreateEvent(e) {
    e.preventDefault();
    if (!title.trim()) return;
    const newEv = { id: 'ev-' + Date.now(), host_id: currentUser?.id || null, host_name: myName, hostName: myName, host_verified: Boolean(currentUser?.is_verified), hostVerified: Boolean(currentUser?.is_verified), title: title.trim(), date_time: dateTime.trim() || 'Upcoming', dateTime: dateTime.trim() || 'Upcoming', venue: venue.trim() || 'Online / Venue TBA', details: details.trim(), interested: [], going: [myId] };
    const next = [newEv, ...events]; setEvents(next); saveEvents(next);
    setTitle(''); setDateTime(''); setVenue(''); setDetails(''); setCreateOpen(false);
    const { hostName, hostVerified, dateTime: dt, ...dbRow } = newEv;
    await supabase.from('zuka_events').insert(dbRow);
  }

  async function toggleStatus(evId, field) {
    let updated = null;
    const next = events.map((ev) => {
      if (ev.id !== evId) return ev;
      const list = Array.isArray(ev[field]) ? ev[field] : [];
      updated = { ...ev, [field]: list.includes(myId) ? list.filter((id) => id !== myId) : [...list, myId] };
      return updated;
    });
    setEvents(next); saveEvents(next);
    if (updated) await supabase.from('zuka_events').update({ [field]: updated[field] }).eq('id', evId);
  }

  async function deleteEvent(evId) {
    const next = events.filter((ev) => ev.id !== evId); setEvents(next); saveEvents(next);
    await supabase.from('zuka_events').delete().eq('id', evId);
  }

  return <div style={{ padding: 16 }}>Loading Events...</div>;
}
