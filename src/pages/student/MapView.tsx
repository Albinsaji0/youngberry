import { useState, useEffect } from "react";
import { Users, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BottomNav } from "@/components/student/BottomNav";
import { MapFriendsPanel } from "@/components/student/map/MapFriendsPanel";
import { MomentSelector } from "@/components/student/MomentSelector";
import { PresenceSignal } from "@/components/student/PresenceSignal";
import { useMoment } from "@/hooks/useMoment";
import { supabase } from "@/integrations/supabase/client";

export default function MapView() {
  const [showFriendsPanel, setShowFriendsPanel] = useState(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [isVisible, setIsVisible] = useState<boolean | null>(null);
  
  const { activeMoment, toggleMoment, getActiveMomentData } = useMoment();
  const activeMomentData = getActiveMomentData();

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch pending friend requests
      const { count } = await supabase
        .from("friend_request")
        .select("*", { count: "exact", head: true })
        .eq("receiver_user_id", user.id)
        .eq("status", "pending");
      
      setPendingRequestsCount(count || 0);

      // Fetch visibility setting
      const { data: profile } = await supabase
        .from("profiles")
        .select("share_location_with_friends")
        .eq("user_id", user.id)
        .single();
      
      setIsVisible(profile?.share_location_with_friends ?? false);
    };

    fetchData();
  }, [showFriendsPanel]);

  return (
    <div className="min-h-screen bg-background flex flex-col relative">
      {/* Floating Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-20 px-4 py-3 bg-background/80 backdrop-blur-lg border-b border-border/50">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <h1 className="text-lg font-semibold text-foreground tracking-tight">Map</h1>
          <Button
            variant="default"
            size="sm"
            onClick={() => setShowFriendsPanel(true)}
            className="gap-2 rounded-full px-4 shadow-sm relative"
          >
            <Users className="h-4 w-4" />
            Friends
            {pendingRequestsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] font-medium rounded-full flex items-center justify-center">
                {pendingRequestsCount > 9 ? "9+" : pendingRequestsCount}
              </span>
            )}
          </Button>
        </div>
      </header>

      {/* Moment Selector */}
      <div className="fixed top-14 left-0 right-0 z-10 bg-background/60 backdrop-blur-md py-3 border-b border-border/30">
        <MomentSelector 
          activeMoment={activeMoment} 
          onMomentToggle={toggleMoment} 
        />
      </div>

      {/* Passive Presence Signal */}
      <div className="fixed top-[7.5rem] left-0 right-0 z-10 px-4 py-2 space-y-1">
        <PresenceSignal moment={activeMomentData} />
        {isVisible !== null && (
          <p className="text-[11px] text-muted-foreground/60 text-center flex items-center justify-center gap-1">
            {isVisible ? (
              <>
                <Eye className="h-3 w-3" />
                You're visible to friends nearby
              </>
            ) : (
              <>
                <EyeOff className="h-3 w-3" />
                You're not visible to friends
              </>
            )}
          </p>
        )}
      </div>

      {/* Map Placeholder - Full Screen */}
      <main className="flex-1 pt-36 pb-20 relative overflow-hidden">
        {/* Subtle Grid Pattern Background */}
        <div 
          className="absolute inset-0 bg-muted"
          style={{
            backgroundImage: `
              linear-gradient(to right, hsl(var(--border) / 0.5) 1px, transparent 1px),
              linear-gradient(to bottom, hsl(var(--border) / 0.5) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px',
          }}
        />
        
        {/* Gradient Overlay for Depth */}
        <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-transparent to-background/40" />
        
        {/* Centered Placeholder Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
          <div className="w-16 h-16 rounded-2xl bg-card shadow-lg flex items-center justify-center mb-5">
            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-primary/30" />
            </div>
          </div>
          <p className="text-sm font-medium text-muted-foreground text-center">
            Map view coming soon
          </p>
          {activeMomentData && (
            <p className="text-xs text-muted-foreground/70 text-center mt-2">
              Will show friends who are also {activeMomentData.label}
            </p>
          )}
        </div>
      </main>

      {/* Bottom Navigation */}
      <BottomNav />

      {/* Friends Panel */}
      <MapFriendsPanel
        open={showFriendsPanel}
        onOpenChange={setShowFriendsPanel}
      />
    </div>
  );
}
