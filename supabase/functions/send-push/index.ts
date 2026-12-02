import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

webpush.setVapidDetails(
  "mailto:admin@zuka.app",
  Deno.env.get("VAPID_PUBLIC_KEY") || "",
  Deno.env.get("VAPID_PRIVATE_KEY") || ""
);

async function pushToUser(supabase: any, userId: string, payload: Record<string, string>) {
  const { data: subs } = await supabase.from("push_subscriptions").select("*").eq("user_id", userId);
  if (!subs?.length) return 0;
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload)
      );
      sent++;
    } catch (err: any) {
      if (err?.statusCode === 410 || err?.statusCode === 404) {
        await supabase.from("push_subscriptions").delete().eq("id", s.id);
      }
    }
  }
  return sent;
}

async function sendBirthdayPushes(supabase: any) {
  const eat = new Date(Date.now() + 3 * 3600 * 1000);
  const mmdd = `${String(eat.getUTCMonth() + 1).padStart(2, "0")}-${String(eat.getUTCDate()).padStart(2, "0")}`;
  const { data: users } = await supabase.from("profiles").select("id, full_name, birth_date").not("birth_date", "is", null);
  const bdays = (users || []).filter((u: any) => String(u.birth_date).slice(5, 10) === mmdd);
  const byFriend: Record<string, any[]> = {};
  for (const b of bdays) {
    const { data: fr } = await supabase.from("friendships").select("user_id, friend_id, requester_id, addressee_id")
      .eq("status", "accepted").or(`user_id.eq.${b.id},friend_id.eq.${b.id},requester_id.eq.${b.id},addressee_id.eq.${b.id}`);
    const ids = new Set<string>();
    for (const f of fr || []) [f.user_id, f.friend_id, f.requester_id, f.addressee_id].forEach((x) => { if (x && x !== b.id) ids.add(x); });
    for (const fid of ids) (byFriend[fid] ||= []).push(b);
  }
  let total = 0;
  for (const [fid, list] of Object.entries(byFriend)) {
    const first = list[0].full_name || "Your friend";
    const others = list.length - 1;
    const body = others === 0 ? `🎂 ${first} has a birthday today.`
      : `🎂 ${first} and ${others} other ${others === 1 ? "friend" : "friends"} have birthdays today.`;
    total += await pushToUser(supabase, fid, {
      title: "Happy birthday to...",
      body,
      url: `/profile/${list[0].id}`,
      actions: [{ action: "wish", title: "Say happy birthday 🎉" }] as any,
    });
  }
  return total;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const body = await req.json().catch(() => ({}));

  if (body.mode === "birthdays") {
    const sent = await sendBirthdayPushes(supabase);
    return new Response(JSON.stringify({ ok: true, sent }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  const rec = body.record;
  if (!rec) return new Response(JSON.stringify({ ok: false }), { headers: corsHeaders });

  if (body.table === "messages" && rec.receiver_id && rec.sender_id !== rec.receiver_id) {
    const { data: s } = await supabase.from("profiles").select("full_name").eq("id", rec.sender_id).single();
    await pushToUser(supabase, rec.receiver_id, {
      title: s?.full_name || "New Message on ZUKA",
      body: rec.content || "📷 Sent an attachment",
      url: "/messages",
    });
  } else if (body.table === "notifications" && rec.user_id && rec.from_user_id !== rec.user_id) {
    const { data: s } = await supabase.from("profiles").select("full_name").eq("id", rec.from_user_id).single();
    const who = s?.full_name || "Someone";
    const text = rec.type === "like" ? `${who} liked your post.`
      : rec.type === "comment" ? `${who} commented on your post.`
      : rec.type === "friend_request" ? `${who} sent you a friend request.`
      : `${who} interacted with you on ZUKA.`;
    await pushToUser(supabase, rec.user_id, { title: "ZUKA", body: text, url: "/" });
  }

  return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
});
