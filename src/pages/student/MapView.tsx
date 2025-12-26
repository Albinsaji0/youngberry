import { useState } from "react";
import { Users, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BottomNav } from "@/components/student/BottomNav";
import { MapFriendsPanel } from "@/components/student/map/MapFriendsPanel";

export default function MapView() {
  const [showFriendsPanel, setShowFriendsPanel] = useState(false);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-foreground">Map</h1>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFriendsPanel(true)}
            className="gap-2"
          >
            <Users className="h-4 w-4" />
            Friends
          </Button>
        </div>
      </header>

      {/* Main Content - Placeholder */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-24">
        <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-6">
          <MapPin className="h-10 w-10 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-medium text-foreground mb-2">Map features coming soon</h2>
        <p className="text-sm text-muted-foreground text-center max-w-xs">
          Discover deals and connect with friends on the map. Stay tuned for updates!
        </p>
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
