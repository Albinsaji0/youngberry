import { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface MenuSectionChipsProps {
  sections: string[];
  activeSection: string;
  onSectionTap: (section: string) => void;
}

export function MenuSectionChips({ sections, activeSection, onSectionTap }: MenuSectionChipsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Auto-scroll to keep active chip visible
  useEffect(() => {
    const activeChip = chipRefs.current[activeSection];
    if (activeChip && containerRef.current) {
      const container = containerRef.current;
      const chipLeft = activeChip.offsetLeft;
      const chipWidth = activeChip.offsetWidth;
      const containerWidth = container.offsetWidth;
      const scrollLeft = container.scrollLeft;

      // If chip is not fully visible, scroll to center it
      if (chipLeft < scrollLeft || chipLeft + chipWidth > scrollLeft + containerWidth) {
        container.scrollTo({
          left: chipLeft - containerWidth / 2 + chipWidth / 2,
          behavior: "smooth"
        });
      }
    }
  }, [activeSection]);

  return (
    <div className="sticky top-0 z-10 bg-background border-b">
      <div 
        ref={containerRef}
        className="flex gap-2 overflow-x-auto p-3 scrollbar-hide"
      >
        {sections.map((section) => (
          <button
            key={section}
            ref={(el) => { chipRefs.current[section] = el; }}
            onClick={() => onSectionTap(section)}
            className={cn(
              "px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors flex-shrink-0",
              activeSection === section
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            {section}
          </button>
        ))}
      </div>
    </div>
  );
}
