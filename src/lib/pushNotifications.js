import { supabase } from "../integrations/supabase/client";

const VAPID_PUBLIC_KEY = "BCfpqPiix2lG839Y9aSstaXe67Nq35Fe1pywIDuxyui1outItb6LkABneu01QoCQjhBFf68trxFZgnqwBvU0pU8";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}

export async function enablePushNotifications(userId) {
  if (!userId || !("serviceWorker" in navigator) || !("PushManager" in window)) return false;
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return false;
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
    const keys = sub.toJSON().keys;
    await supabase.from("push_subscriptions").upsert(
      { user_id: userId, endpoint: sub.endpoint, p256dh: keys.p256dh, auth: keys.auth },
      { onConflict: "endpoint" }
    );
    return true;
  } catch (err) {
    console.error("Push setup failed:", err);
    return false;
  }
}
