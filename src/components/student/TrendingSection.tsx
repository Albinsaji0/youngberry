import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Flame, TrendingUp, MapPin, Users, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoThumbnail } from "./VideoThumbnail";

interface TrendingDeal {
  id: string;
  title: string;
  deal_image_url: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  redemption_count: number;
  business: {
    name: string;
    city: string | null;
  };
}

interface TrendingPost {
  id: string;
  caption: string | null;
  media_url: string;
  media_type: string;
  reaction_count: number;
  deal_id: string | null;
  video_duration_seconds: number | null;
  business: {
    name: string;
  };
}

interface TrendingSectionProps {
  userCity: string | null;
  type?: "deals" | "posts" | "mixed";
}

export function TrendingSection({ userCity, type = "mixed" }: TrendingSectionProps) {
  const [trendingDeals, setTrendingDeals] = useState<TrendingDeal[]>([]);
  const [trendingPosts, setTrendingPosts] = useState<TrendingPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userCity) {
      fetchTrending();
    }
  }, [userCity, type]);

  const fetchTrending = async () => {
    if (!userCity) return;
    
    setLoading(true);
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayISO = today.toISOString();
      
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
      const twoDaysAgoISO = twoDaysAgo.toISOString();

      // Fetch trending deals (most redeemed today)
      if (type === "deals" || type === "mixed") {
        const { data: redemptionsData } = await supabase
          .from("redemption")
          .select(`
            deal_id,
            deal:deal_id (
              id,
              title,
              deal_image_url,
              discount_percent,
              discount_amount,
              redemption_count,
              status,
              business:business_id (
                name,
                city
              )
            )
          `)
          .gte("redeemed_at", todayISO)
          .limit(50);

        if (redemptionsData) {
          // Group by deal and count
          const dealCounts: Record<string, { deal: TrendingDeal; count: number }> = {};
          
          redemptionsData.forEach((r: any) => {
            if (r.deal && r.deal.status === "active" && r.deal.business?.city?.toLowerCase().includes(userCity.toLowerCase())) {
              if (!dealCounts[r.deal.id]) {
                dealCounts[r.deal.id] = { deal: r.deal, count: 0 };
              }
              dealCounts[r.deal.id].count++;
            }
          });

          const sortedDeals = Object.values(dealCounts)
            .sort((a, b) => b.count - a.count)
            .slice(0, 5)
            .map(d => d.deal);

          setTrendingDeals(sortedDeals);
        }
      }

      // Fetch trending posts (most reacted in last 48 hours)
      if (type === "posts" || type === "mixed") {
        const { data: postsData } = await supabase
          .from("merchant_post")
          .select(`
            id,
            caption,
            media_url,
            media_type,
            reaction_count,
            deal_id,
            video_duration_seconds,
            business:business_id (
              name
            )
          `)
          .ilike("city", `%${userCity}%`)
          .gte("created_at", twoDaysAgoISO)
          .gt("reaction_count", 0)
          .order("reaction_count", { ascending: false })
          .limit(5);

        if (postsData) {
          setTrendingPosts(postsData as TrendingPost[]);
        }
      }
    } catch (error) {
      console.error("Error fetching trending:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Today's New</h2>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="w-40 h-48 flex-shrink-0 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const hasContent = trendingDeals.length > 0 || trendingPosts.length > 0;

  if (!hasContent) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        <h2 className="font-semibold">Today's New</h2>
        {userCity && (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {userCity}
          </span>
        )}
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
        {/* Trending Deals */}
        {trendingDeals.map((deal) => (
          <Link
            key={`deal-${deal.id}`}
            to={`/student/deals/${deal.id}`}
            className="flex-shrink-0"
          >
            <Card className="w-40 overflow-hidden hover:shadow-md transition-shadow">
              <div className="relative h-24 bg-muted">
                {deal.deal_image_url ? (
                  <img
                    src={deal.deal_image_url}
                    alt={deal.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/20">
                    <Flame className="h-8 w-8 text-primary/40" />
                  </div>
                )}
                {(deal.discount_percent || deal.discount_amount) && (
                  <Badge className="absolute top-2 right-2 bg-primary text-xs">
                    {deal.discount_percent ? `${deal.discount_percent}%` : `£${deal.discount_amount}`}
                  </Badge>
                )}
              </div>
              <div className="p-2 space-y-1">
                <p className="text-xs font-medium line-clamp-2">{deal.title}</p>
                <p className="text-[10px] text-muted-foreground truncate">{deal.business.name}</p>
                <div className="flex items-center gap-1 text-[10px] text-orange-600">
                  <Flame className="h-3 w-3" />
                  <span>{deal.redemption_count}+ redeemed</span>
                </div>
              </div>
            </Card>
          </Link>
        ))}

        {/* Trending Posts - Navigate to post detail, not deal */}
        {trendingPosts.map((post) => (
          <Link
            key={`post-${post.id}`}
            to={`/student/posts/${post.id}`}
            className="flex-shrink-0"
          >
            <Card className="w-40 overflow-hidden hover:shadow-md transition-shadow">
              <div className="relative h-24 bg-muted">
                {post.media_type === "video" ? (
                  <VideoThumbnail
                    videoUrl={post.media_url}
                    alt={post.caption || "Video post"}
                    className="h-full w-full"
                    duration={post.video_duration_seconds}
                  />
                ) : (
                  <img
                    src={post.media_url}
                    alt={post.caption || "Post"}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute top-2 right-2 bg-black/50 rounded-full px-2 py-0.5 flex items-center gap-1">
                  <span className="text-[10px] text-white">🔥 {post.reaction_count}</span>
                </div>
                {post.deal_id && (
                  <Badge className="absolute bottom-1 left-1 bg-primary/90 text-[9px] px-1.5 py-0.5">
                    Deal
                  </Badge>
                )}
              </div>
              <div className="p-2 space-y-1">
                <p className="text-xs text-muted-foreground truncate">{post.business.name}</p>
                {post.caption && (
                  <p className="text-[10px] line-clamp-2">{post.caption}</p>
                )}
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Users className="h-3 w-3" />
                  <span>Popular with students</span>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}