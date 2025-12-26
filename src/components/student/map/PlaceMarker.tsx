import { Marker } from "react-leaflet";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";

export interface Place {
  id: string;
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  logoUrl?: string;
  activeDealsCount: number;
  topDeal?: string;
  distance?: number;
}

interface PlaceMarkerProps {
  place: Place;
  isHighlighted?: boolean;
  onSelect: (place: Place) => void;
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

export function PlaceMarker({ place, isHighlighted, onSelect }: PlaceMarkerProps) {
  const categoryData = CATEGORY_ICONS[place.category.toLowerCase()] || CATEGORY_ICONS.other;
  const pulseClass = isHighlighted ? "animate-pulse-place" : "";

  const createIcon = () => {
    return L.divIcon({
      className: "custom-marker",
      html: `
        <div class="relative ${pulseClass}">
          <div 
            class="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shadow-lg border-2 border-card"
            style="background: ${categoryData.color}; display: flex; align-items: center; justify-content: center;"
          >
            ${categoryData.icon}
          </div>
          ${place.activeDealsCount > 0 ? `
            <div class="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs font-bold rounded-full flex items-center justify-center border border-card">
              ${place.activeDealsCount}
            </div>
          ` : ""}
        </div>
      `,
      iconSize: [44, 44],
      iconAnchor: [22, 44],
    });
  };

  return (
    <Marker
      position={[place.lat, place.lng]}
      icon={createIcon()}
      eventHandlers={{
        click: () => onSelect(place),
      }}
    />
  );
}

export function PlaceBottomSheet({ 
  place, 
  onClose 
}: { 
  place: Place; 
  onClose: () => void;
}) {
  const categoryData = CATEGORY_ICONS[place.category.toLowerCase()] || CATEGORY_ICONS.other;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[1000] animate-slide-up">
      <div className="bg-card rounded-t-3xl shadow-2xl p-6 pb-8 max-w-lg mx-auto">
        <div 
          className="w-12 h-1 bg-muted rounded-full mx-auto mb-4 cursor-pointer" 
          onClick={onClose} 
        />
        
        <div className="flex items-start gap-4">
          <div 
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-md shrink-0"
            style={{ background: categoryData.color }}
          >
            {place.logoUrl ? (
              <img 
                src={place.logoUrl} 
                alt={place.name} 
                className="w-full h-full object-cover rounded-2xl"
              />
            ) : (
              categoryData.icon
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-semibold text-foreground truncate">{place.name}</h3>
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
              <MapPin className="w-3.5 h-3.5" />
              <span className="truncate">{place.address}</span>
            </div>
            <div className="flex gap-2 mt-2">
              <Badge variant="secondary" className="capitalize">{place.category}</Badge>
              {place.activeDealsCount > 0 && (
                <Badge variant="outline">
                  {place.activeDealsCount} deal{place.activeDealsCount !== 1 ? "s" : ""}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {place.topDeal && (
          <div className="mt-4 bg-primary/10 rounded-xl px-4 py-3">
            <p className="text-sm font-medium text-primary">
              💰 {place.topDeal}
            </p>
          </div>
        )}

        <Button asChild className="w-full mt-4" size="lg">
          <Link to={`/student/deals?business=${place.id}`}>
            View Deals
            <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </Button>
      </div>
    </div>
  );
}