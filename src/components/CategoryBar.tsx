import { useState } from "react";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const categories = [
  "All",
  "Fashion",
  "Food & Drink",
  "Technology",
  "Beauty",
  "Travel & Entertainment",
  "Health & Wellbeing",
  "Learning",
  "Earning",
  "Household",
];

const CategoryBar = () => {
  const [selected, setSelected] = useState("All");

  return (
    <div className="bg-card border-b border-border">
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 px-4 py-3">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelected(category)}
              className={cn(
                "px-4 py-2 rounded-full font-medium text-sm transition-all duration-200 whitespace-nowrap",
                selected === category
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
            >
              {category}
            </button>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
};

export default CategoryBar;
