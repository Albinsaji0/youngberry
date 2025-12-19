import { cn } from "@/lib/utils";

interface ShopModalTabsProps {
  activeTab: "deal" | "menu";
  onTabChange: (tab: "deal" | "menu") => void;
}

export function ShopModalTabs({ activeTab, onTabChange }: ShopModalTabsProps) {
  return (
    <div className="sticky top-0 z-10 bg-background border-b flex-shrink-0">
      <div className="flex">
        <button
          onClick={() => onTabChange("deal")}
          className={cn(
            "flex-1 py-3 text-sm font-medium transition-colors relative",
            activeTab === "deal"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Deal
          {activeTab === "deal" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
          )}
        </button>
        <button
          onClick={() => onTabChange("menu")}
          className={cn(
            "flex-1 py-3 text-sm font-medium transition-colors relative",
            activeTab === "menu"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Menu
          {activeTab === "menu" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
          )}
        </button>
      </div>
    </div>
  );
}
