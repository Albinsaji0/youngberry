import { Eye, EyeOff, Shield } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface LocationPrivacyToggleProps {
  isSharing: boolean;
  onToggle: (sharing: boolean) => void;
}

export function LocationPrivacyToggle({ isSharing, onToggle }: LocationPrivacyToggleProps) {
  return (
    <div className="fixed top-4 right-4 z-[1000]">
      <button
        onClick={() => onToggle(!isSharing)}
        className={cn(
          "flex items-center gap-2 px-4 py-2.5 rounded-full shadow-lg transition-all text-sm font-medium",
          isSharing
            ? "bg-green-500/90 text-white"
            : "bg-card text-muted-foreground"
        )}
      >
        {isSharing ? (
          <>
            <Eye className="w-4 h-4" />
            <span className="hidden sm:inline">Visible to friends</span>
          </>
        ) : (
          <>
            <EyeOff className="w-4 h-4" />
            <span className="hidden sm:inline">Hidden</span>
          </>
        )}
      </button>
    </div>
  );
}

export function LocationPrivacySheet({ 
  isSharing, 
  onToggle,
  onClose 
}: { 
  isSharing: boolean; 
  onToggle: (sharing: boolean) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-[1001] animate-slide-up">
      <div className="bg-card rounded-t-3xl shadow-2xl p-6 pb-8 max-w-lg mx-auto">
        <div 
          className="w-12 h-1 bg-muted rounded-full mx-auto mb-4 cursor-pointer" 
          onClick={onClose} 
        />
        
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Shield className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">Location Privacy</h3>
            <p className="text-sm text-muted-foreground">Control who sees you on the map</p>
          </div>
        </div>

        <div className="bg-muted/30 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Show me on the map</p>
              <p className="text-sm text-muted-foreground">Friends can see your approximate area</p>
            </div>
            <Switch
              checked={isSharing}
              onCheckedChange={onToggle}
            />
          </div>

          <div className="border-t border-border pt-4 space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="w-4 h-4" />
              <span>Only approximate location shared (grid area)</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Eye className="w-4 h-4" />
              <span>Only visible to friends you've added</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <EyeOff className="w-4 h-4" />
              <span>Hidden after 60 minutes of inactivity</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}