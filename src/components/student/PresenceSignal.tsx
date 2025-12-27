import { Moment } from "@/hooks/useMoment";

interface PresenceSignalProps {
  moment: Moment | null;
  count?: number;
}

// Returns an approximate, anonymous count string
function getApproximateCount(count: number): string {
  if (count === 0) return "No students";
  if (count === 1) return "1 student";
  if (count <= 5) return "A few students";
  if (count <= 12) return `${count} students`;
  if (count <= 20) return "About a dozen students";
  if (count <= 50) return "Many students";
  return "Lots of students";
}

export function PresenceSignal({ moment, count = 0 }: PresenceSignalProps) {
  // For now, show mock counts - this would be fetched from backend in production
  const mockCount = moment ? Math.floor(Math.random() * 25) + 3 : 0;
  const displayCount = count || mockCount;

  if (!moment) {
    return (
      <p className="text-xs text-muted-foreground/80 text-center">
        👀 Select a moment to see who's around
      </p>
    );
  }

  return (
    <p className="text-xs text-muted-foreground/80 text-center">
      🔥 {getApproximateCount(displayCount)} nearby are {moment.label}
    </p>
  );
}
