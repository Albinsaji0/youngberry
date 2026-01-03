import { Search } from "lucide-react";

interface SearchTriggerProps {
  onClick: () => void;
  className?: string;
}

export function SearchTrigger({ onClick, className }: SearchTriggerProps) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 w-full px-3 py-2 rounded-full bg-muted/50 text-muted-foreground text-sm hover:bg-muted transition-colors ${className}`}
    >
      <Search className="h-4 w-4" />
      <span>Search businesses...</span>
    </button>
  );
}
