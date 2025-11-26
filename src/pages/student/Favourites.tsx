import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Heart, MapPin } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

interface FavouriteDeal {
  id: string;
  deal: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    image_url: string | null;
    discount_percent: number | null;
    discount_amount: number | null;
    business: {
      name: string;
      city: string | null;
    };
  };
}

export default function StudentFavourites() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [favourites, setFavourites] = useState<FavouriteDeal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFavourites();
  }, []);

  const fetchFavourites = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }

      const { data, error } = await supabase
        .from("favourite")
        .select(`
          id,
          deal:deal_id (
            id,
            title,
            description,
            category,
            image_url,
            discount_percent,
            discount_amount,
            business:business_id (
              name,
              city
            )
          )
        `)
        .eq("user_id", user.id)
        .not("deal_id", "is", null)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setFavourites(data || []);
    } catch (error) {
      console.error("Error fetching favourites:", error);
      toast({
        title: "Error",
        description: "Couldn't load your favourites",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const removeFavourite = async (favouriteId: string) => {
    try {
      const { error } = await supabase
        .from("favourite")
        .delete()
        .eq("id", favouriteId);

      if (error) throw error;

      toast({
        title: "Removed",
        description: "Deal removed from favourites",
      });

      fetchFavourites();
    } catch (error) {
      console.error("Error removing favourite:", error);
      toast({
        title: "Error",
        description: "Couldn't remove favourite",
        variant: "destructive",
      });
    }
  };

  const getDiscountText = (deal: FavouriteDeal["deal"]) => {
    if (deal.discount_percent) {
      return `${deal.discount_percent}% off`;
    } else if (deal.discount_amount) {
      return `£${deal.discount_amount} off`;
    }
    return "Special offer";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20 flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold">My Favourites</h1>
          <p className="text-muted-foreground">Deals you've saved</p>
        </div>

        {favourites.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-12 w-12" />}
            title="No favourites yet"
            description="Tap the heart on a deal you love to save it here for quick access."
            action={{
              label: "Find Deals",
              onClick: () => navigate("/student/home"),
            }}
          />
        ) : (
          <div className="space-y-4">
            {favourites.map((fav) => (
              <Card
                key={fav.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => navigate(`/student/deals/${fav.deal.id}`)}
              >
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {fav.deal.image_url && (
                      <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0">
                        <img
                          src={fav.deal.image_url}
                          alt={fav.deal.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold line-clamp-1">{fav.deal.title}</h3>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="flex-shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFavourite(fav.id);
                          }}
                        >
                          <Heart className="h-4 w-4 fill-primary text-primary" />
                        </Button>
                      </div>

                      {fav.deal.description && (
                        <CardDescription className="line-clamp-2 text-xs mb-2">
                          {fav.deal.description}
                        </CardDescription>
                      )}

                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="secondary" className="text-xs">
                          {fav.deal.category}
                        </Badge>
                        <Badge variant="default" className="text-xs">
                          {getDiscountText(fav.deal)}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        <span>{fav.deal.business.name}</span>
                        {fav.deal.business.city && <span>• {fav.deal.business.city}</span>}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
