import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Heart, MapPin, Bookmark, MessageCircle, Flame, ArrowLeft, Clock } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";

interface FavouriteDeal {
  id: string;
  created_at: string;
  deal: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    image_url: string | null;
    deal_image_url: string | null;
    discount_percent: number | null;
    discount_amount: number | null;
    end_date: string | null;
    business: {
      name: string;
      city: string | null;
    };
  };
}

interface ReactedPost {
  id: string;
  emoji: string;
  created_at: string;
  post: {
    id: string;
    caption: string | null;
    media_url: string;
    media_type: string;
    reaction_count: number;
    deal_id: string | null;
    business: {
      name: string;
      city: string | null;
    };
    deal?: {
      id: string;
      title: string;
      discount_percent: number | null;
    } | null;
  };
}

export default function StudentFavourites() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [favourites, setFavourites] = useState<FavouriteDeal[]>([]);
  const [reactedPosts, setReactedPosts] = useState<ReactedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    fetchSavedItems();
  }, []);

  const fetchSavedItems = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }

      // Fetch favourite deals
      const { data: favData, error: favError } = await supabase
        .from("favourite")
        .select(`
          id,
          created_at,
          deal:deal_id (
            id,
            title,
            description,
            category,
            image_url,
            deal_image_url,
            discount_percent,
            discount_amount,
            end_date,
            business:business_id (
              name,
              city
            )
          )
        `)
        .eq("user_id", user.id)
        .not("deal_id", "is", null)
        .order("created_at", { ascending: false });

      if (favError) throw favError;
      setFavourites(favData || []);

      // Fetch reacted posts
      const { data: reactData, error: reactError } = await supabase
        .from("post_reaction")
        .select(`
          id,
          emoji,
          created_at,
          post:post_id (
            id,
            caption,
            media_url,
            media_type,
            reaction_count,
            deal_id,
            business:business_id (
              name,
              city
            ),
            deal:deal_id (
              id,
              title,
              discount_percent
            )
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (reactError) throw reactError;
      setReactedPosts(reactData || []);
    } catch (error) {
      console.error("Error fetching saved items:", error);
      toast({
        title: "Error",
        description: "Couldn't load your saved items",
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
        description: "Deal removed from saved",
      });

      setFavourites(prev => prev.filter(f => f.id !== favouriteId));
    } catch (error) {
      console.error("Error removing favourite:", error);
      toast({
        title: "Error",
        description: "Couldn't remove item",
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

  const getExpiryText = (endDate: string | null) => {
    if (!endDate) return null;
    const date = new Date(endDate);
    const now = new Date();
    if (date < now) return "Expired";
    return `Expires ${formatDistanceToNow(date, { addSuffix: true })}`;
  };

  // Combine and sort by most recent interaction
  const allItems = [
    ...favourites.map(f => ({ type: "deal" as const, item: f, date: new Date(f.created_at) })),
    ...reactedPosts.map(r => ({ type: "post" as const, item: r, date: new Date(r.created_at) })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-full" />
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold">My Stuff</h1>
              <p className="text-sm text-muted-foreground">Saved deals & reacted posts</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="all" className="text-sm">
              All ({allItems.length})
            </TabsTrigger>
            <TabsTrigger value="deals" className="text-sm">
              <Bookmark className="h-4 w-4 mr-1" />
              Deals ({favourites.length})
            </TabsTrigger>
            <TabsTrigger value="posts" className="text-sm">
              <MessageCircle className="h-4 w-4 mr-1" />
              Posts ({reactedPosts.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-3">
            {allItems.length === 0 ? (
              <EmptyState
                icon={<Bookmark className="h-12 w-12" />}
                title="Nothing saved yet"
                description="Save deals or react to posts and they'll appear here for quick access."
                action={{
                  label: "Explore Deals",
                  onClick: () => navigate("/student/deals"),
                }}
              />
            ) : (
              allItems.map((entry) => (
                entry.type === "deal" ? (
                  <DealCard
                    key={`deal-${entry.item.id}`}
                    favourite={entry.item as FavouriteDeal}
                    onRemove={removeFavourite}
                    getDiscountText={getDiscountText}
                    getExpiryText={getExpiryText}
                  />
                ) : (
                  <PostCard
                    key={`post-${entry.item.id}`}
                    reaction={entry.item as ReactedPost}
                  />
                )
              ))
            )}
          </TabsContent>

          <TabsContent value="deals" className="space-y-3">
            {favourites.length === 0 ? (
              <EmptyState
                icon={<Heart className="h-12 w-12" />}
                title="No saved deals"
                description="Tap the heart on a deal to save it here for quick access."
                action={{
                  label: "Find Deals",
                  onClick: () => navigate("/student/deals"),
                }}
              />
            ) : (
              favourites.map((fav) => (
                <DealCard
                  key={fav.id}
                  favourite={fav}
                  onRemove={removeFavourite}
                  getDiscountText={getDiscountText}
                  getExpiryText={getExpiryText}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="posts" className="space-y-3">
            {reactedPosts.length === 0 ? (
              <EmptyState
                icon={<Flame className="h-12 w-12" />}
                title="No reacted posts"
                description="React to posts on the home feed and they'll appear here."
                action={{
                  label: "Browse Feed",
                  onClick: () => navigate("/student/home"),
                }}
              />
            ) : (
              reactedPosts.map((reaction) => (
                <PostCard key={reaction.id} reaction={reaction} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>

      <BottomNav />
    </div>
  );
}

// Deal Card Component
function DealCard({
  favourite,
  onRemove,
  getDiscountText,
  getExpiryText,
}: {
  favourite: FavouriteDeal;
  onRemove: (id: string) => void;
  getDiscountText: (deal: FavouriteDeal["deal"]) => string;
  getExpiryText: (endDate: string | null) => string | null;
}) {
  const navigate = useNavigate();
  const expiryText = getExpiryText(favourite.deal.end_date);
  const isExpired = expiryText === "Expired";
  const imageUrl = favourite.deal.deal_image_url || favourite.deal.image_url;

  return (
    <Card
      className={`cursor-pointer hover:shadow-md transition-shadow ${isExpired ? "opacity-60" : ""}`}
      onClick={() => navigate(`/student/deals/${favourite.deal.id}`)}
    >
      <CardContent className="p-4">
        <div className="flex gap-4">
          {imageUrl && (
            <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
              <img
                src={imageUrl}
                alt={favourite.deal.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-semibold text-sm line-clamp-1">{favourite.deal.title}</h3>
              <Button
                variant="ghost"
                size="icon"
                className="flex-shrink-0 h-8 w-8"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(favourite.id);
                }}
              >
                <Heart className="h-4 w-4 fill-primary text-primary" />
              </Button>
            </div>

            <p className="text-xs text-muted-foreground mb-2 truncate">
              {favourite.deal.business.name}
              {favourite.deal.business.city && ` • ${favourite.deal.business.city}`}
            </p>

            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="default" className="text-xs">
                {getDiscountText(favourite.deal)}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {favourite.deal.category}
              </Badge>
              {expiryText && (
                <span className={`text-[10px] flex items-center gap-1 ${isExpired ? "text-destructive" : "text-muted-foreground"}`}>
                  <Clock className="h-3 w-3" />
                  {expiryText}
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Post Card Component
function PostCard({ reaction }: { reaction: ReactedPost }) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (reaction.post.deal_id) {
      navigate(`/student/deals/${reaction.post.deal_id}`);
    } else {
      navigate("/student/home");
    }
  };

  return (
    <Card
      className="cursor-pointer hover:shadow-md transition-shadow"
      onClick={handleClick}
    >
      <CardContent className="p-4">
        <div className="flex gap-4">
          <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted relative">
            <img
              src={reaction.post.media_url}
              alt={reaction.post.caption || "Post"}
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-1 right-1 bg-black/50 rounded-full h-6 w-6 flex items-center justify-center">
              <span className="text-sm">{reaction.emoji}</span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <p className="font-medium text-sm truncate">{reaction.post.business.name}</p>
              <span className="text-xs text-muted-foreground flex-shrink-0">
                {formatDistanceToNow(new Date(reaction.created_at), { addSuffix: true })}
              </span>
            </div>

            {reaction.post.caption && (
              <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                {reaction.post.caption}
              </p>
            )}

            <div className="flex items-center gap-2 flex-wrap">
              {reaction.post.reaction_count > 0 && (
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <Flame className="h-3 w-3 text-orange-500" />
                  {reaction.post.reaction_count} reactions
                </span>
              )}
              {reaction.post.deal && (
                <Badge variant="outline" className="text-[10px]">
                  {reaction.post.deal.discount_percent 
                    ? `${reaction.post.deal.discount_percent}% off`
                    : "Deal attached"
                  }
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}