import { X, Heart, Sparkles, MapPin, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Deal {
  id: string;
  is_boosted: boolean;
  boost_expires_at: string | null;
  business: {
    id: string;
    name: string;
    logo_url: string | null;
    banner_url: string | null;
    main_image_url: string | null;
    category: string | null;
    city: string | null;
    is_verified: boolean | null;
  };
}

interface ShopModalHeroProps {
  deal: Deal;
  isFavourite: boolean;
  onToggleFavourite: () => void;
  onClose: () => void;
}

export function ShopModalHero({ deal, isFavourite, onToggleFavourite, onClose }: ShopModalHeroProps) {
  const { business } = deal;
  const heroImage = business.banner_url || business.main_image_url;
  const isBoosted = deal.is_boosted && (!deal.boost_expires_at || new Date(deal.boost_expires_at) > new Date());

  return (
    <div className="relative flex-shrink-0">
      {/* Banner Image */}
      <div className="h-40 bg-muted overflow-hidden">
        {heroImage ? (
          <img
            src={heroImage}
            alt={business.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5" />
        )}
        
        {/* Overlay gradient for readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      </div>

      {/* Close Button */}
      <Button
        variant="secondary"
        size="icon"
        onClick={onClose}
        className="absolute top-3 left-3 rounded-full h-8 w-8 shadow-lg bg-background/80 backdrop-blur-sm"
      >
        <X className="h-4 w-4" />
      </Button>

      {/* Favourite & Boosted */}
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <Button
          variant="secondary"
          size="icon"
          onClick={onToggleFavourite}
          className="rounded-full h-8 w-8 shadow-lg bg-background/80 backdrop-blur-sm"
        >
          <Heart className={`h-4 w-4 ${isFavourite ? 'fill-red-500 text-red-500' : ''}`} />
        </Button>
        {isBoosted && (
          <Badge className="bg-primary shadow-lg">
            <Sparkles className="h-3 w-3 mr-1" />
            Boosted
          </Badge>
        )}
      </div>

      {/* Business Info Overlay */}
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <div className="flex items-end gap-3">
          {/* Logo */}
          <div className="h-16 w-16 rounded-xl bg-background shadow-lg overflow-hidden flex-shrink-0 border-2 border-background">
            {business.logo_url ? (
              <img
                src={business.logo_url}
                alt={business.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-primary/10 flex items-center justify-center">
                <span className="text-2xl font-bold text-primary">
                  {business.name.charAt(0)}
                </span>
              </div>
            )}
          </div>

          {/* Name & Info */}
          <div className="flex-1 min-w-0 pb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-white truncate">
                {business.name}
              </h2>
              {business.is_verified && (
                <Badge variant="secondary" className="gap-1 text-xs bg-white/20 text-white border-0">
                  <CheckCircle className="h-3 w-3" />
                  Verified
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 text-white/80 text-sm mt-0.5">
              {business.category && (
                <Badge variant="secondary" className="text-xs bg-white/20 text-white border-0">
                  {business.category}
                </Badge>
              )}
              {business.city && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {business.city}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
