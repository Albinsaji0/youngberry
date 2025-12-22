import { Flame, Users, MapPin, TrendingUp } from "lucide-react";

interface SocialProofBadgeProps {
  type: "reactions" | "redemptions" | "popular";
  count?: number;
  city?: string;
  className?: string;
}

export function SocialProofBadge({ type, count, city, className = "" }: SocialProofBadgeProps) {
  if (type === "reactions" && count && count > 0) {
    return (
      <div className={`flex items-center gap-1.5 text-xs text-muted-foreground ${className}`}>
        <span className="text-sm">🔥</span>
        <span>{count} student{count !== 1 ? "s" : ""} reacted</span>
      </div>
    );
  }

  if (type === "redemptions" && count && count > 0) {
    const displayCount = count >= 100 ? "100+" : count;
    const timeText = count > 10 ? "this week" : "today";
    
    return (
      <div className={`flex items-center gap-1.5 text-xs text-muted-foreground ${className}`}>
        <TrendingUp className="h-3.5 w-3.5 text-green-500" />
        <span>{displayCount} redemption{count !== 1 ? "s" : ""} {timeText}</span>
      </div>
    );
  }

  if (type === "popular" && city) {
    return (
      <div className={`flex items-center gap-1.5 text-xs text-muted-foreground ${className}`}>
        <Users className="h-3.5 w-3.5 text-primary" />
        <span>Popular with {city} students</span>
      </div>
    );
  }

  return null;
}

interface VerifiedStudentBadgeProps {
  city?: string;
  className?: string;
}

export function VerifiedStudentBadge({ city, className = "" }: VerifiedStudentBadgeProps) {
  return (
    <div className={`inline-flex items-center gap-1.5 text-xs bg-primary/10 text-primary px-2 py-1 rounded-full ${className}`}>
      <svg
        className="h-3.5 w-3.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
      <span>Verified student{city ? ` • ${city}` : ""}</span>
    </div>
  );
}