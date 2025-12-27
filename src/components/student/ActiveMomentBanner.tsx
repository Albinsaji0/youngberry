import { X } from "lucide-react";
import { Moment, MomentId } from "@/hooks/useMoment";
import { Button } from "@/components/ui/button";

interface ActiveMomentBannerProps {
  moment: Moment;
  onClear: () => void;
}

export function ActiveMomentBanner({ moment, onClear }: ActiveMomentBannerProps) {
  return (
    <div className="flex items-center justify-between px-4 py-2 bg-primary/10 border-b border-primary/20">
      <div className="flex items-center gap-2">
        <span className="text-lg">{moment.emoji}</span>
        <span className="text-sm font-medium text-foreground">
          You're in <span className="text-primary">{moment.label}</span> mode
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 rounded-full hover:bg-primary/20"
        onClick={onClear}
      >
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
