import { Heart, Store, Clock, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { useState } from "react";

interface MerchantCardProps {
  name: string;
  offer: string;
  logo: string;
  daysLeft?: number;
  isBoosted?: boolean;
  inStore?: boolean;
  isLarge?: boolean;
}

const MerchantCard = ({
  name,
  offer,
  logo,
  daysLeft,
  isBoosted,
  inStore,
  isLarge = false,
}: MerchantCardProps) => {
  const [isFavorite, setIsFavorite] = useState(false);

  return (
    <Card
      className={cn(
        "relative overflow-hidden transition-all duration-300 hover:scale-[1.02] cursor-pointer group",
        isLarge ? "min-w-[280px]" : "w-full",
        isBoosted && "shadow-boost border-boost/30 border-2"
      )}
    >
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="w-16 h-16 bg-muted rounded-xl flex items-center justify-center overflow-hidden">
            <img src={logo} alt={name} className="w-full h-full object-cover" />
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsFavorite(!isFavorite);
            }}
            className="transition-all duration-200"
          >
            <Heart
              className={cn(
                "w-5 h-5 transition-all",
                isFavorite ? "fill-secondary text-secondary" : "text-muted-foreground"
              )}
            />
          </button>
        </div>

        <h3 className="font-semibold text-lg mb-1 line-clamp-1">{name}</h3>
        <p className="text-primary font-bold text-xl mb-3">{offer}</p>

        <div className="flex flex-wrap gap-2">
          {daysLeft && (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
              <Clock className="w-3 h-3" />
              {daysLeft} days left
            </span>
          )}
          {isBoosted && (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-boost/20 text-accent-foreground font-medium">
              <Zap className="w-3 h-3 fill-boost text-boost" />
              Boosted
            </span>
          )}
          {inStore && (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-success/20 text-success font-medium">
              <Store className="w-3 h-3" />
              In-store
            </span>
          )}
        </div>
      </div>

      {isBoosted && (
        <div className="absolute top-0 right-0 w-20 h-20 bg-boost/10 rounded-bl-full opacity-50" />
      )}
    </Card>
  );
};

export default MerchantCard;
