import { Users, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

export type MapMode = "friends" | "places";

interface MapModeSwitcherProps {
  mode: MapMode;
  onModeChange: (mode: MapMode) => void;
}

export function MapModeSwitcher({ mode, onModeChange }: MapModeSwitcherProps) {
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[1000]">
      <div className="bg-card rounded-full shadow-xl p-1.5 flex gap-1">
        <button
          onClick={() => onModeChange("friends")}
          className={cn(
            "flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all",
            mode === "friends"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          )}
        >
          <Users className="w-4 h-4" />
          Friends
        </button>
        <button
          onClick={() => onModeChange("places")}
          className={cn(
            "flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all",
            mode === "places"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          )}
        >
          <MapPin className="w-4 h-4" />
          Places
        </button>
      </div>
    </div>
  );
}