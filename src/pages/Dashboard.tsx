import { ZukaDiagPanel } from "@/components/zuka/ZukaDiagPanel";
import { ZukaErrorBoundary } from "@/components/zuka/ZukaErrorBoundary";
import GlobalSearch from "@/components/zuka/GlobalSearch";
import ZukaBackNav from "../components/zuka/ZukaBackNav";
const ZukaEvents = lazy(() => import("@/components/zuka/ZukaEvents"));
const ZukaFoundations = lazy(() => import("@/components/zuka/ZukaFoundations"));
const ZukaPages = lazy(() => import("@/components/zuka/ZukaPages"));
const ZukaGroups = lazy(() => import("@/components/zuka/ZukaGroups"));
const SavedItems = lazy(() => import("@/components/zuka/SavedItems"));
const ZukaCallModal = lazy(() => import("@/components/zuka/ZukaCallModal"));
const ZukaMenu = lazy(() => import("@/components/zuka/ZukaMenu"));
import React, { useState, useEffect, lazy, Suspense } from "react";
import { useAuthStore } from "@/stores/authStore";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/zuka/Header";
import LeftSidebar from "@/components/zuka/LeftSidebar";
import Feed from "@/components/zuka/Feed";
import { FriendsView, NotificationsView } from "@/components/zuka/FriendsAndNotifs";
const Messenger = lazy(() => import("@/components/zuka/Messenger"));
const Reels = lazy(() => import("@/components/zuka/Reels"));
const Marketplace = lazy(() => import("@/components/zuka/Marketplace"));
const Profile = lazy(() => import("@/components/zuka/Profile"));
import RightSidebar from "@/components/zuka/RightSidebar";

const Dashboard = (props: any) => {
  const storeProfile = useAuthStore((s) => s.profile);
  const [localProfile, setLocalProfile] = useState(() => { try { return JSON.parse(localStorage.getItem("zuka_profile_cache") || "null"); } catch { return null; } });
  const profile = localProfile || storeProfile;
  React.useEffect(() => { if (!storeProfile?.id) return; import("@/integrations/supabase/client").then(({ supabase }) => { supabase.from("profiles").select("*").eq("id", storeProfile.id).maybeSingle().then(({ data }) => { if (data) setLocalProfile(data); try { localStorage.setItem("zuka_profile_cache", JSON.stringify(data)); } catch {} }); }); }, [storeProfile?.id]);
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [activeTab, _setActiveTab] = useState(() => (new URLSearchParams(window.location.search).get("safepay_seller") || localStorage.getItem("zuka_safepay_deal")) ? "messages" : (new URLSearchParams(window.location.search).get("foundation") ? "foundations" : "feed"));
  const [tabHistory, setTabHistory] = useState<string[]>([]);
  const setActiveTab = (next: any) => _setActiveTab((prev) => { const t = typeof next === "function" ? next(prev) : next; if (t && t !== prev) setTabHistory((x) => [...x.slice(-15), prev]); return t; });
  const goBackStep = () => { if (initialReel) return setInitialReel(null); if (menuOpen) return setMenuOpen(false); if (viewedProfile) setViewedProfile(null); setTabHistory((x) => { if (x.length) { _setActiveTab(x[x.length - 1]); return x.slice(0, -1); } _setActiveTab("feed"); return []; }); };
  (window as any).__ZUKA_SET_TAB__ = setActiveTab;
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatTarget, setChatTarget] = useState(null);
  const [viewedProfile, setViewedProfile] = useState(null);
  const [initialReel, setInitialReel] = useState<any>(null);
  useEffect(() => { (window as any).__ZUKA_SET_TAB__ = setActiveTab; const h = (e: any) => { if (e?.detail) { setInitialReel(e.detail); } }; window.addEventListener("zuka:open-reel", h); const navH = (ev: any) => { if (ev?.detail) setActiveTab(ev.detail); }; window.addEventListener("zuka:navigate-tab", navH); const pf = setTimeout(() => { import("@/components/zuka/Messenger").catch(() => {}); import("@/components/zuka/Reels").catch(() => {}); import("@/components/zuka/Marketplace").catch(() => {}); import("@/components/zuka/Profile").catch(() => {}); import("@/components/zuka/ZukaMenu").catch(() => {}); import("@/components/zuka/ZukaGroups").catch(() => {}); import("@/components/zuka/SavedItems").catch(() => {}); import("@/components/zuka/ZukaEvents").catch(() => {}); import("@/components/zuka/ZukaFoundations").catch(() => {}); import("@/components/zuka/ZukaPages").catch(() => {}); import("@/components/zuka/ZukaCallModal").catch(() => {}); }, 1500); return () => window.removeEventListener("zuka:open-reel", h); window.removeEventListener("zuka:navigate-tab", navH); }, []);

  useEffect(() => { const stopAllMedia = () => { if (document.hidden) { try { document.querySelectorAll("audio, video").forEach((el) => (el as HTMLMediaElement).pause()); if ((window as any).__zukaDraftAudio) (window as any).__zukaDraftAudio.pause(); } catch {} } }; const forcePause = () => { try { document.querySelectorAll("audio, video").forEach((el) => (el as HTMLMediaElement).pause()); if ((window as any).__zukaDraftAudio) (window as any).__zukaDraftAudio.pause(); } catch {} }; document.addEventListener("visibilitychange", stopAllMedia); window.addEventListener("pagehide", forcePause); window.addEventListener("blur", forcePause); return () => { document.removeEventListener("visibilitychange", stopAllMedia); window.removeEventListener("pagehide", forcePause); window.removeEventListener("blur", forcePause); }; }, []);
  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  useEffect(() => {
    if (!profile?.id) return;
    const ringCh = supabase.channel(`ring-${profile.id}`)
      .on("broadcast", { event: "incoming-call" }, ({ payload }) => {
        if (payload?.caller && payload?.offer) {
          setIncomingCall(payload);
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(ringCh); };
  }, [profile?.id]);

const openAnyProfile = (person: any, fallbackName?: string, fallbackAvatar?: string) => {
    const uid = typeof person === "string" ? person : (person?.id || person?.user_id || person?.author_id || null);
    if (!uid) return;
    const obj = typeof person === "object" && person !== null
      ? { ...person, id: uid, full_name: person.full_name || fallbackName || "", avatar_url: person.avatar_url || fallbackAvatar || "" }
      : { id: uid, full_name: fallbackName || "", avatar_url: fallbackAvatar || "" };
    setInitialReel(null);
    setViewedProfile(obj);
    setActiveTab("profile");
  };
  useEffect(() => { if (props?.initialFriendId) openAnyProfile(props.initialFriendId); else if (props?.initialOpenOwnProfile) { setViewedProfile(null); setActiveTab("profile"); } }, [props?.initialFriendId, props?.initialOpenOwnProfile]);
  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F0F2F5", color: "#050505" }}>
      {incomingCall && profile && (
        <ZukaCallModal
          currentUser={profile}
          peer={incomingCall.caller}
          mode={incomingCall.mode || "audio"}
          incomingOffer={incomingCall.offer}
          onClose={() => setIncomingCall(null)}
        />
      )}
      <Header
        activeTab={activeTab}
        setActiveTab={(tab) => { setActiveTab(tab); setMenuOpen(false); }}
        onOpenMenu={() => setMenuOpen(!menuOpen)}
      />

      <ZukaBackNav activeTab={activeTab} menuOpen={menuOpen} initialReel={!!initialReel} onBack={() => { setActiveTab("feed"); setMenuOpen(false); }}/>{menuOpen && (
    <ZukaMenu
      profile={profile}
      onClose={() => setMenuOpen(false)}
      onNavigateTab={(tab) => setActiveTab(tab)}
      onOpenProfile={() => { setViewedProfile(null); setActiveTab("profile"); }}
            onOpenUserProfile={openAnyProfile}
      onOpenAI={() => { setChatTarget({ id: "zuka-ai", full_name: "ZUKA AI", username: "zuka_ai", is_ai: true, is_verified: true }); setActiveTab("messenger"); }}
      onLogout={handleLogout}
    />
  )}

      <div style={{ maxWidth: "1440px", margin: "0 auto", display: "flex", justifyContent: "space-between", paddingTop: "4px" }}>
        <div className="hidden lg:block w-[320px] shrink-0">
          <LeftSidebar userProfile={profile} />
        </div>

        <main style={{ flex: 1, maxWidth: "680px", margin: "0 auto", width: "100%" }}>
        <ZukaDiagPanel />
        {(() => { if (typeof window !== "undefined") { (window as any).__ZUKA_OPEN_PROFILE__ = openAnyProfile; } return null; })()}
          <div style={{ display: activeTab === "feed" ? "block" : "none" }}><ZukaErrorBoundary name="Feed"><Feed
              userProfile={profile}
              onOpenUserProfile={openAnyProfile}
              onOpenProfile={() => { setViewedProfile(null); setActiveTab("profile"); }}
              /></ZukaErrorBoundary></div>
{activeTab === "profile" && (
            <ZukaErrorBoundary name="Profile"><Profile
              currentUser={profile}
              targetProfile={viewedProfile}
              onBack={() => { setActiveTab("feed"); setMenuOpen(false); }}
              onOpenMessenger={(person) => {
                if (person) setChatTarget(person);
                setActiveTab("messenger");
              }}
              onProfileUpdated={(updated) => setLocalProfile(updated)}
            /></ZukaErrorBoundary>
          )}
          {activeTab === "friends" && (
            <FriendsView
              userProfile={profile}
              onMessageUser={(person) => { setChatTarget(person); setActiveTab("messenger"); }}
            />
          )}
          <Suspense fallback={<div style={{ padding: "32px", textAlign: "center", color: "#65676B", fontWeight: 600 }}>Loading...</div>}>
        {activeTab === "messenger" && <ZukaErrorBoundary name="Messenger"><Messenger currentUser={profile} initialPeer={chatTarget} onOpenUserProfile={openAnyProfile} /></ZukaErrorBoundary>}
          {activeTab === "reels" && (<div style={{ position: "fixed", inset: 0, zIndex: 9999, backgroundColor: "#000" }}><ZukaErrorBoundary name="Reels"><Reels userProfile={profile} initialReel={initialReel} onBackToFeed={() => { (window as any).__ZUKA_OPEN_REEL__ = null; setInitialReel(null); setActiveTab("feed"); }} onOpenUserProfile={(uid: any) => { setActiveTab("feed"); setViewedProfile(uid); }} /></ZukaErrorBoundary></div>)}
          {activeTab === "notifications" && <NotificationsView userProfile={profile} onOpenTab={(tab) => setActiveTab(tab)} onOpenUserProfile={openAnyProfile} />}
          {activeTab === "marketplace" && (
          <ZukaErrorBoundary name="Marketplace"><Marketplace userProfile={profile} onOpenUserProfile={openAnyProfile}
            onMessageSeller={(sellerId, sellerName, msg) => {
              if (sellerId) setChatTarget({ id: sellerId, full_name: sellerName, prefill: msg });
              setActiveTab("messenger");
            }}
          /></ZukaErrorBoundary>
        )}
        {activeTab === "saved" && <SavedItems currentUserId={profile?.id} onBack={() => { setActiveTab("feed"); setMenuOpen(false); }} />}
        {activeTab === "groups" && <ZukaGroups currentUser={profile} onBack={() => { setActiveTab("feed"); setMenuOpen(false); }} />}
        {activeTab === "pages" && <ZukaPages currentUser={profile} onBack={() => { setActiveTab("feed"); setMenuOpen(false); }} />}
              {activeTab === "search" && <GlobalSearch currentUser={profile} onBack={() => { setActiveTab("feed"); setMenuOpen(false); }} onOpenMessenger={(person: any) => { if (person) setChatTarget(person); setActiveTab("messenger"); }} onOpenReel={(r: any) => setInitialReel(r)} onOpenTab={(t: string) => setActiveTab(t)} />}
              {activeTab === "foundations" && <ZukaFoundations profile={profile} initialId={new URLSearchParams(window.location.search).get("foundation")} onClose={() => { setActiveTab("feed"); setMenuOpen(false); }} />}
      {activeTab === "events" && <ZukaEvents currentUser={profile} onBack={() => { setActiveTab("feed"); setMenuOpen(false); }} />}
        </Suspense>
      </main>

        <div className="hidden xl:block w-[320px] shrink-0">
          <RightSidebar userProfile={profile} />
        </div>

      {initialReel && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, backgroundColor: "#000" }}>
          <Reels userProfile={profile} initialReel={initialReel} onBackToFeed={() => { (window as any).__ZUKA_OPEN_REEL__ = null; setInitialReel(null); }} onOpenUserProfile={(uid: any) => { setInitialReel(null); setViewedProfile(uid); }} />
        </div>
      )}
      </div>
    </div>
  );
};

export default (p: any) => <Suspense fallback={null}><Dashboard {...p} /></Suspense>;
