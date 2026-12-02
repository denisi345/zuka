import { supabase } from '@/integrations/supabase/client';
export async function runZukaMoneyAudit() {
  const out = [];
  const { data: cfg, error: cErr } = await supabase.from('system_settings').select('*').eq('id', 1).maybeSingle();
  const bt = Number(cfg?.blue_tick_price_tzs || 0), bst = Number(cfg?.boost_price_tzs || 0), pct = Number(cfg?.gift_commission_percent ?? -1);
  out.push({ name: 'Pricing & Commission', ok: !cErr && bt > 0 && bst > 0 && pct >= 0, msg: `BT:${bt} | Boost:${bst} | Comm:${pct}%` });
  return out;
}
