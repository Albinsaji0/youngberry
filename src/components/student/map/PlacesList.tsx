import { Place } from "./PlaceMarker";
import { Badge } from "@/components/ui/badge";
import { MapPin } from "lucide-react";
import { formatDistance } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface PlacesListProps {
  places: Place[];
  selectedPlaceId?: string;
  onSelectPlace: (place: Place) => void;
}

const CATEGORY_ICONS: Record<string, { icon: string; color: string }> = {
  food: { icon: "🍔", color: "hsl(25, 95%, 53%)" },
  cafe: { icon: "☕", color: "hsl(30, 80%, 50%)" },
  restaurant: { icon: "🍽️", color: "hsl(25, 95%, 53%)" },
  nightlife: { icon: "🌙", color: "hsl(280, 70%, 50%)" },
  bar: { icon: "🍻", color: "hsl(280, 70%, 50%)" },
  retail: { icon: "🛍️", color: "hsl(200, 70%, 50%)" },
  fitness: { icon: "💪", color: "hsl(150, 70%, 45%)" },
  beauty: { icon: "💇", color: "hsl(330, 70%, 60%)" },
  entertainment: { icon: "🎬", color: "hsl(45, 90%, 50%)" },
  other: { icon: "📍", color: "hsl(0, 84%, 60%)" },
};

export function PlacesList({ places, selectedPlaceId, onSelectPlace }: PlacesListProps) {
  if (places.length === 0) {
    return (
      <div className="p-6 text-center">
        <MapPin className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">No places with deals nearby</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 p-4 max-h-64 overflow-y-auto">
      {places.map((place) => {
        const categoryData = CATEGORY_ICONS[place.category.toLowerCase()] || CATEGORY_ICONS.other;
        const isSelected = place.id === selectedPlaceId;

        return (
          <button
            key={place.id}
            onClick={() => onSelectPlace(place)}
            className={cn(
              "w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all",
              isSelected 
                ? "bg-primary/10 ring-2 ring-primary" 
                : "bg-muted/30 hover:bg-muted/50"
            )}
          >
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
              style={{ background: categoryData.color }}
            >
              {categoryData.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{place.name}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="capitalize">{place.category}</span>
                {place.distance && (
                  <>
                    <span>•</span>
                    <span>{formatDistance(place.distance)}</span>
                  </>
                )}
              </div>
            </div>
            {place.activeDealsCount > 0 && (
              <Badge variant="secondary" className="shrink-0">
                {place.activeDealsCount} deal{place.activeDealsCount !== 1 ? "s" : ""}
              </Badge>
            )}
          </button>
        );
      })}
    </div>
  );
}