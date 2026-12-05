import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

const verifiedCache = {};

export default function ZukaBadge({ size = 16, userId = null }) {
  const [ok, setOk] = useState(() => (!userId ? true : Boolean(verifiedCache[userId])));

  useEffect(() => {
    if (!userId) { setOk(true); return; }
    if (userId in verifiedCache) { setOk(Boolean(verifiedCache[userId])); return; }
    let live = true;
    supabase.from('profiles').select('is_verified').eq('id', userId).maybeSingle().then(({ data }) => {
      const v = data?.is_verified === true;
      verifiedCache[userId] = v;
      if (live) setOk(v);
    }).catch(() => {});
    return () => { live = false; };
  }, [userId]);

  if (!ok) return null;

  return (
    <svg width={Math.round((Number(size) || 16) * 1.25) + 2} height={Math.round((Number(size) || 16) * 1.25) + 2} viewBox="0 0 24 24" fill="none" aria-label="ZUKA Verified" style={{ display: 'inline-block', verticalAlign: '-3px', marginLeft: '5px', flexShrink: 0 }}>
      <path d="M12 2L14.8 4.2L18.4 3.8L19.6 7.2L22.6 9.2L21.8 12.7L23.2 16L20.4 18.3L19.8 21.8L16.2 21.8L13.7 24L12 22.8L10.3 24L7.8 21.8L4.2 21.8L3.6 18.3L0.8 16L2.2 12.7L1.4 9.2L4.4 7.2L5.6 3.8L9.2 4.2L12 2Z" fill="#1877F2" />
      <path d="M9.5 12.3L11.2 14L15 10.2" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
