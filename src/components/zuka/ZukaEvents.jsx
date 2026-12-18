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

  const shown = subTab === 'your' ? events.filter((ev) => ev.going.includes(myId) || ev.interested.includes(myId)) : events;
  return (
    <div style={{ backgroundColor: '#F0F2F5', minHeight: 'calc(100vh - 98px)', paddingBottom: '28px' }}>
      <div style={{ backgroundColor: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderBottom: '1px solid #E4E6EB' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" onClick={() => setSubTab('upcoming')} style={{ padding: '7px 14px', borderRadius: '18px', border: 'none', backgroundColor: subTab === 'upcoming' ? '#E7F3FF' : '#F0F2F5', color: subTab === 'upcoming' ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>Upcoming</button>
          <button type="button" onClick={() => setSubTab('your')} style={{ padding: '7px 14px', borderRadius: '18px', border: 'none', backgroundColor: subTab === 'your' ? '#E7F3FF' : '#F0F2F5', color: subTab === 'your' ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>Your Events</button>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} style={{ backgroundColor: '#E7F3FF', color: '#1877F2', border: 'none', borderRadius: '18px', padding: '7px 14px', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}><Plus size={16} /> Create</button>
      </div>
      {shown.length === 0 ? (
        <div style={{ backgroundColor: '#FFFFFF', textAlign: 'center', padding: '48px 20px', color: '#65676B' }}><Calendar size={42} color="#B0B3B8" style={{ marginBottom: '10px' }} /><div style={{ fontWeight: 700, fontSize: '16px', color: '#050505', marginBottom: '4px' }}>No events yet</div><div style={{ fontSize: '13px' }}>Tap + Create to host a concert, meetup, or celebration on ZUKA.</div></div>
      ) : shown.map((ev) => {
        const isInterested = ev.interested.includes(myId), isGoing = ev.going.includes(myId), isHost = String(ev.host_id || '') === myId;
        return (
          <div key={ev.id} style={{ backgroundColor: '#FFFFFF', marginTop: '8px', borderTop: '1px solid #E4E6EB', borderBottom: '1px solid #E4E6EB', overflow: 'hidden' }}>
            <div style={{ height: '74px', background: 'linear-gradient(135deg, #F3425F 0%, #1877F2 100%)', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <span style={{ backgroundColor: '#FFFFFF', color: '#F3425F', fontWeight: 800, fontSize: '11px', padding: '4px 10px', borderRadius: '14px', textTransform: 'uppercase' }}>{ev.dateTime || ev.date_time || 'Upcoming'}</span>
              {isHost && <button type="button" onClick={() => deleteEvent(ev.id)} style={{ backgroundColor: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '8px', padding: '5px 8px', color: '#D32F2F', cursor: 'pointer' }}><Trash2 size={15} /></button>}
            </div>
            <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontWeight: 800, fontSize: '17px', color: '#050505' }}>{ev.title}</div>
              <div style={{ fontSize: '13px', color: '#65676B', display: 'flex', alignItems: 'center', gap: '5px' }}><MapPin size={14} /><span>{ev.venue} • Hosted by {ev.hostName || ev.host_name || 'ZUKA'}</span><ZukaBadge userId={ev.host_id} verified={Boolean(ev.hostVerified || ev.host_verified)} size={12} /></div>
              {ev.details && <div style={{ fontSize: '14px', color: '#050505', marginTop: '2px' }}>{ev.details}</div>}
              <div style={{ fontSize: '12px', color: '#65676B', marginTop: '2px' }}>{ev.interested.length} interested • {ev.going.length} going</div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <button type="button" onClick={() => toggleStatus(ev.id, 'interested')} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', backgroundColor: isInterested ? '#E7F3FF' : '#F0F2F5', color: isInterested ? '#1877F2' : '#050505', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', cursor: 'pointer' }}><Star size={15} fill={isInterested ? '#1877F2' : 'none'} /> Interested</button>
                <button type="button" onClick={() => toggleStatus(ev.id, 'going')} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', backgroundColor: isGoing ? '#1877F2' : '#F0F2F5', color: isGoing ? '#FFFFFF' : '#050505', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', cursor: 'pointer' }}><Check size={15} /> Going</button>
                <button type="button" onClick={() => { try { navigator.clipboard?.writeText(window.location.href); } catch {} setCopiedId(ev.id); setTimeout(() => setCopiedId(''), 2000); }} style={{ padding: '8px 12px', borderRadius: '8px', border: 'none', backgroundColor: '#F0F2F5', color: '#050505', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}><Share2 size={15} /> {copiedId === ev.id ? 'Copied!' : 'Share'}</button>
              </div>
            </div>
          </div>
        );
      })}
      {createOpen && (
        <div onClick={() => setCreateOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 1200, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <form onSubmit={handleCreateEvent} onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', padding: '16px', width: '100%', maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <strong style={{ fontSize: '17px', color: '#050505' }}>Create an Event</strong>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event name" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '14px' }} />
            <input type="text" value={dateTime} onChange={(e) => setDateTime(e.target.value)} placeholder="Date & Time (e.g. Sat, Nov 21 at 7:00 PM)" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '14px' }} />
            <input type="text" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Location or Online link" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '14px' }} />
            <textarea rows={2} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Event details..." style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CED0D4', fontSize: '14px' }} />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}><button type="button" onClick={() => setCreateOpen(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#E4E6EB', fontWeight: 700, cursor: 'pointer' }}>Cancel</button><button type="submit" style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#1877F2', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>Create Event</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
