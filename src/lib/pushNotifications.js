import { supabase } from "../integrations/supabase/client";

const VAPID_PUBLIC_KEY = "BCfpqPiix2lG839Y9aSstaXe67Nq35Fe1pywIDuxyui1outItb6LkABneu01QoCQjhBFf68trxFZgnqwBvU0pU8";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}
