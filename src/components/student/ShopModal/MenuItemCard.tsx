import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  tags: string[] | null;
  is_available: boolean;
}

interface MenuItemCardProps {
  item: MenuItem;
}

export function MenuItemCard({ item }: MenuItemCardProps) {
  const isUnavailable = !item.is_available;

  return (
    <div 
      className={cn(
        "flex justify-between items-start gap-4 p-3 rounded-lg transition-colors",
        isUnavailable 
          ? "opacity-50 bg-muted/30" 
          : "hover:bg-muted/50"
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-2 flex-wrap">
          <p className={cn("font-medium", isUnavailable && "text-muted-foreground")}>
            {item.name}
          </p>
          {item.tags && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {item.tags.map((tag, i) => (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="text-[10px] uppercase px-1.5 py-0"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
        {item.description && (
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
            {item.description}
          </p>
        )}
        {isUnavailable && (
          <p className="text-xs text-muted-foreground mt-1 italic">
            Currently unavailable
          </p>
        )}
      </div>
      <p className={cn(
        "font-semibold whitespace-nowrap",
        isUnavailable && "text-muted-foreground"
      )}>
        £{item.price.toFixed(2)}
      </p>
    </div>
  );
}
