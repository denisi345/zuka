import { ZukaSpeedEngine } from "@/lib/zukaSpeed";
import { ZukaAutoTranslator } from "@/lib/i18n";
import GuestSafePay from "./pages/GuestSafePay";
import { supabase } from "./integrations/supabase/client";
import { isGateOpen } from "./lib/gatekeeper";
import { enablePushNotifications } from "./lib/pushNotifications";
import React from "react";

import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuthStore } from "@/stores/authStore";
import { useEffect } from "react";
import { useFriendsStore } from "@/stores/friendsStore";

// Pages
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Leaderboard from "./pages/Leaderboard";
import Friends from "./pages/Friends";
import Profile from "./pages/Profile";
import FriendProfile from "./pages/FriendProfile";
import NotFound from "./pages/NotFound";
import PublicSupportListener from "./components/zuka/PublicSupportListener";
import ZukaDiagnostics from "./components/zuka/ZukaDiagnostics";

// Auth-protected route
const ProtectedRoute = ({ children, path }: { children: JSX.Element, path: string }) => {
  console.log(`🛡️ [PROTECTED ROUTE] Checking auth for ${path}`);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  
  console.log(`🛡️ [PROTECTED ROUTE] Auth state for ${path}:`, { 
    isAuthenticated, 
    userId: user?.id,
    hasProfile: !!profile,
    isInitialized
  });

  // Don't redirect until auth is initialized
  if (!isInitialized) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    console.log(`🛡️ [PROTECTED ROUTE] Not authenticated, redirecting from ${path} to login`);
    return <Navigate to="/" replace />;
  }
  
  console.log(`🛡️ [PROTECTED ROUTE] Authenticated, rendering ${path}`);
  return children;
};

const queryClient = new QueryClient();

// Global state initialization 
supabase.rpc("expire_blue_ticks").then(()=>{},()=>{});
const AppInitializer = () => { try { const r = new URLSearchParams(window.location.search).get("ref"); if (r && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r)) localStorage.setItem("zuka_ref", r); const sp=new URLSearchParams(window.location.search);const sl=sp.get("safepay_seller");if(sl&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sl)){localStorage.setItem("zuka_safepay_deal",JSON.stringify({sellerId:sl,item:(sp.get("item")||"").slice(0,120),amount:Number(sp.get("amount")||0)||"",cur:sp.get("cur")==="USD"?"USD":"TZS"}));} } catch {}
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const refreshFriends = useFriendsStore((state) => state.refreshFriends);
  
  // Initialize friends data when authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      console.log("🌐 [APP] User is authenticated, initializing friends data");
      enablePushNotifications(user.id); try { const r = localStorage.getItem("zuka_ref"); const isNew = user?.created_at && (Date.now() - new Date(user.created_at).getTime()) < 900000; if (isGateOpen("invites_enabled") && isNew && r && r !== user.id) { localStorage.removeItem("zuka_ref"); supabase.from("follows").upsert({ follower_id: user.id, following_id: r }).then(() => {}).catch(() => {}); } } catch {}
      refreshFriends().catch(err => {
        console.error("🌐 [APP] Failed to load initial friends data:", err);
      });
    }
  }, [isAuthenticated, user, refreshFriends]);
  
  
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    const uid = String(user.id);
    const ch = supabase.channel('zuka-online-presence', { config: { presence: { key: uid } } });
    const syncPresence = () => {
      const ids = new Set(Object.keys(ch.presenceState()));
      (window as any).__ZUKA_ONLINE_IDS__ = ids;
      window.dispatchEvent(new CustomEvent('zuka-presence', { detail: ids }));
    };
    ch.on('presence', { event: 'sync' }, syncPresence)
      .on('presence', { event: 'join' }, syncPresence)
      .on('presence', { event: 'leave' }, syncPresence)
      .subscribe(async (st) => { if (st === 'SUBSCRIBED') await ch.track({ user_id: uid, online_at: Date.now() }); });
    const ping = () => supabase.from('profiles').update({ last_seen_at: new Date().toISOString() }).eq('id', uid).then(() => {});
    ping();
    const iv = setInterval(ping, 45000);
    return () => { clearInterval(iv); supabase.removeChannel(ch); };
  }, [isAuthenticated, user?.id]);

  return null;
};

class RootGuard extends React.Component<any, { err: string | null }> { constructor(p: any) { super(p); this.state = { err: null }; } static getDerivedStateFromError(e: any) { return { err: String(e?.message || e) }; } render() { if (isGateOpen("maintenance_mode")) return <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#F0F2F5", color: "#050505", padding: 24, textAlign: "center" }}><h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>ZUKA Maintenance Mode</h1><p style={{ color: "#65676B", maxWidth: 360, marginBottom: 16 }}>ZUKA ipo kwenye matengenezo mafupi ya kuboresha huduma. Tutarejea hivi punde.</p><button onClick={() => window.location.reload()} style={{ background: "#1877F2", color: "#fff", border: "none", borderRadius: 10, padding: "10px 20px", fontWeight: 700, cursor: "pointer" }}>Jaribu Tena</button></div>; return this.state.err ? <div style={{ padding: 20, background: "#F0F2F5", color: "#050505", minHeight: "100vh" }}><button onClick={() => { window.location.href = "/dashboard"; }}>← Back</button><p>{this.state.err}</p></div> : this.props.children; } }
const FriendRoute = () => { const { friendId } = useParams(); return <Dashboard initialFriendId={friendId} />; };
const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserRouter>
        <AppInitializer />
        
        <RootGuard><Routes>
          {/* Public routes */}
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
            <Route path="/pay" element={<GuestSafePay />} />
          
          {/* Protected routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute path="/dashboard">
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/leaderboard" 
            element={
              <ProtectedRoute path="/leaderboard">
                <Leaderboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/friends" 
            element={
              <ProtectedRoute path="/friends">
                <Friends />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute path="/profile">
                <Dashboard initialOwnProfile />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile/:friendId" 
            element={
              <ProtectedRoute path="/profile/:friendId">
                <FriendRoute />
              </ProtectedRoute>
            } 
          />
          
          {/* Catch all */}
          <Route path="*" element={<NotFound />} />
        </Routes></RootGuard>
        <Toaster />
        <SonnerToaster />
        <PublicSupportListener />
        <ZukaDiagnostics />
      <ZukaAutoTranslator />
      <ZukaSpeedEngine />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
