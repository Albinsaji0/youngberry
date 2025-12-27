import { cn } from "@/lib/utils";
import { MOMENTS, MomentId } from "@/hooks/useMoment";

interface MomentSelectorProps {
  activeMoment: MomentId | null;
  onMomentToggle: (momentId: MomentId) => void;
  className?: string;
}

export function MomentSelector({ activeMoment, onMomentToggle, className }: MomentSelectorProps) {
  return (
    <div className={cn("overflow-x-auto scrollbar-hide", className)}>
      <div className="flex gap-2 px-4 min-w-max">
        {MOMENTS.map((moment) => (
          <button
            key={moment.id}
            onClick={() => onMomentToggle(moment.id)}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap",
              activeMoment === moment.id
                ? "bg-primary text-primary-foreground shadow-md"
                : "bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground border border-border/50"
            )}
          >
            <span>{moment.emoji}</span>
            <span>{moment.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
