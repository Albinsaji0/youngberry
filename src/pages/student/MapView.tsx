import { useState } from "react";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BottomNav } from "@/components/student/BottomNav";
import { MapFriendsPanel } from "@/components/student/map/MapFriendsPanel";

export default function MapView() {
  const [showFriendsPanel, setShowFriendsPanel] = useState(false);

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
            className="gap-2 rounded-full px-4 shadow-sm"
          >
            <Users className="h-4 w-4" />
            Friends
          </Button>
        </div>
      </header>

      {/* Map Placeholder - Full Screen */}
      <main className="flex-1 pt-14 pb-20 relative overflow-hidden">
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
