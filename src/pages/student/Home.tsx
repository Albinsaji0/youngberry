import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Play, Tag, Heart, Flame, Star, ThumbsUp, PartyPopper, Cookie, RefreshCw, Loader2, ArrowRight, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { NotificationBell } from "@/components/student/NotificationBell";
import { NotificationDrawer } from "@/components/student/NotificationDrawer";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDistanceToNow } from "date-fns";
import { TrendingSection } from "@/components/student/TrendingSection";
import { StudentIdentityBanner } from "@/components/student/StudentIdentityBanner";

interface MerchantPost {
  id: string;
  business_id: string;
  caption: string | null;
  media_url: string;
  media_type: "image" | "video";
  video_duration_seconds: number | null;
  deal_id: string | null;
  city: string;
  category: string | null;
  reaction_count: number;
  created_at: string;
  business: {
    id: string;
    name: string;
    logo_url: string | null;
    city: string | null;
  };
  deal?: {
    id: string;
    title: string;
    discount_percent: number | null;
    discount_amount: number | null;
  } | null;
  user_reaction?: string | null;
}

const POST_CATEGORIES = [
  { value: null, label: "All" },
  { value: "food", label: "Food" },
  { value: "coffee", label: "Coffee" },
  { value: "beauty", label: "Hair & Beauty" },
  { value: "entertainment", label: "Entertainment" },
  { value: "groceries", label: "Groceries" },
  { value: "tech", label: "Tech" },
];

const EMOJI_OPTIONS = [
  { emoji: "❤️", icon: Heart, label: "Love" },
  { emoji: "🔥", icon: Flame, label: "Fire" },
  { emoji: "😍", icon: Star, label: "Heart Eyes" },
  { emoji: "👏", icon: ThumbsUp, label: "Clap" },
  { emoji: "🙌", icon: PartyPopper, label: "Celebrate" },
  { emoji: "😋", icon: Cookie, label: "Yummy" },
];

export default function StudentHome() {
  const [posts, setPosts] = useState<MerchantPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userCity, setUserCity] = useState<string | null>(null);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [reactingPostId, setReactingPostId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { toast } = useToast();

  // Get user's city from GPS
  const detectCity = useCallback(async () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location not supported",
        description: "Your browser doesn't support location services.",
        variant: "destructive",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          // Reverse geocode to get city
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${position.coords.latitude}&lon=${position.coords.longitude}&format=json`
          );
          const data = await response.json();
          const city = data.address?.city || data.address?.town || data.address?.village || "Cambridge";
          setUserCity(city);
        } catch (error) {
          console.error("Error reverse geocoding:", error);
          setUserCity("Cambridge"); // Default
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        setUserCity("Cambridge"); // Default
      }
    );
  }, [toast]);

  useEffect(() => {
    detectCity();
  }, [detectCity]);

  const fetchPosts = useCallback(async () => {
    if (!userCity) return;
    
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Fetch posts for user's city
      const { data: postsData, error } = await supabase
        .from("merchant_post")
        .select(`
          *,
          business:business_id (
            id,
            name,
            logo_url,
            city
          ),
          deal:deal_id (
            id,
            title,
            discount_percent,
            discount_amount
          )
        `)
        .ilike("city", `%${userCity}%`)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;

      // Fetch user's reactions if logged in
      let userReactions: Record<string, string> = {};
      if (user && postsData && postsData.length > 0) {
        const postIds = postsData.map(p => p.id);
        const { data: reactions } = await supabase
          .from("post_reaction")
          .select("post_id, emoji")
          .eq("user_id", user.id)
          .in("post_id", postIds);
        
        if (reactions) {
          userReactions = reactions.reduce((acc, r) => {
            acc[r.post_id] = r.emoji;
            return acc;
          }, {} as Record<string, string>);
        }
      }

      const transformedPosts = (postsData || []).map((post: any) => ({
        ...post,
        user_reaction: userReactions[post.id] || null,
      }));

      setPosts(transformedPosts);
    } catch (error) {
      console.error("Error fetching posts:", error);
      toast({
        title: "Error",
        description: "Couldn't load feed. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userCity, toast]);

  useEffect(() => {
    if (userCity) {
      fetchPosts();
    }
  }, [userCity, fetchPosts]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchPosts();
  };

  const handleReaction = async (postId: string, emoji: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to react to posts.",
          variant: "destructive",
        });
        return;
      }

      setReactingPostId(postId);
      const post = posts.find(p => p.id === postId);
      
      if (post?.user_reaction === emoji) {
        // Remove reaction
        const { error } = await supabase
          .from("post_reaction")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
        
        if (error) throw error;
        
        setPosts(prev => prev.map(p => 
          p.id === postId 
            ? { ...p, user_reaction: null, reaction_count: Math.max(0, p.reaction_count - 1) }
            : p
        ));
      } else {
        // Add/update reaction (upsert)
        if (post?.user_reaction) {
          // Delete existing first
          await supabase
            .from("post_reaction")
            .delete()
            .eq("post_id", postId)
            .eq("user_id", user.id);
        }
        
        const { error } = await supabase
          .from("post_reaction")
          .insert({
            post_id: postId,
            user_id: user.id,
            emoji,
          });
        
        if (error) throw error;
        
        setPosts(prev => prev.map(p => 
          p.id === postId 
            ? { 
                ...p, 
                user_reaction: emoji, 
                reaction_count: p.user_reaction ? p.reaction_count : p.reaction_count + 1 
              }
            : p
        ));
      }
    } catch (error) {
      console.error("Error toggling reaction:", error);
      toast({
        title: "Error",
        description: "Couldn't update reaction. Please try again.",
        variant: "destructive",
      });
    } finally {
      setReactingPostId(null);
    }
  };

  const PostSkeleton = () => (
    <Card className="overflow-hidden">
      <div className="p-3 flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20 mt-1" />
        </div>
      </div>
      <Skeleton className="aspect-square w-full" />
      <CardContent className="p-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3 mt-2" />
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-blue-50 border-b border-blue-100">
        <div className="max-w-lg mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-foreground">Youngberry</h1>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <RefreshCw className={`h-5 w-5 ${refreshing ? "animate-spin" : ""}`} />
              </Button>
              <NotificationBell onClick={() => setNotificationDrawerOpen(true)} />
            </div>
          </div>
          {userCity && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
              <MapPin className="h-3.5 w-3.5" />
              <span>{userCity}</span>
            </div>
          )}
        </div>
        
        {/* Category Filter Strip */}
        <div className="border-t border-blue-100 bg-blue-50">
          <div className="max-w-lg mx-auto px-4 py-2">
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {POST_CATEGORIES.map((cat) => (
                <button
                  key={cat.value || "all"}
                  onClick={() => setSelectedCategory(cat.value)}
                  className={`h-8 rounded-full px-3 text-sm font-medium whitespace-nowrap flex-shrink-0 transition-colors ${
                    selectedCategory === cat.value
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <NotificationDrawer 
        open={notificationDrawerOpen} 
        onOpenChange={setNotificationDrawerOpen}
      />

      {/* Feed */}
      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Student Identity Banner */}
        {userCity && !loading && (
          <StudentIdentityBanner city={userCity} />
        )}

        {/* Trending Section */}
        {userCity && !loading && (
          <TrendingSection userCity={userCity} type="posts" />
        )}

        {loading ? (
          <>
            <PostSkeleton />
            <PostSkeleton />
            <PostSkeleton />
          </>
        ) : posts.filter(p => !selectedCategory || p.category === selectedCategory).length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No posts nearby"
            description={selectedCategory 
              ? `No posts in this category yet. Try "All" to see more!`
              : `No merchant posts in ${userCity || "your area"} yet. Check back soon!`}
          />
        ) : (
          posts
            .filter(p => !selectedCategory || p.category === selectedCategory)
            .map((post) => (
            <Card key={post.id} className="overflow-hidden">
              {/* Post Header */}
              <div className="p-3 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-muted overflow-hidden flex items-center justify-center">
                  {post.business.logo_url ? (
                    <img
                      src={post.business.logo_url}
                      alt={post.business.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-muted-foreground">
                      {post.business.name.charAt(0)}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{post.business.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>

              {/* Media */}
              <div className="relative aspect-square bg-muted">
                {post.media_type === "video" ? (
                  <div className="relative h-full w-full">
                    <video
                      src={post.media_url}
                      className="h-full w-full object-cover"
                      controls
                      playsInline
                    />
                    <div className="absolute top-2 right-2 bg-black/50 rounded px-1.5 py-0.5 flex items-center gap-1">
                      <Play className="h-3 w-3 text-white" />
                      <span className="text-xs text-white">
                        {post.video_duration_seconds ? `${post.video_duration_seconds}s` : "Video"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <img
                    src={post.media_url}
                    alt={post.caption || "Post"}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              {/* Caption & Reactions */}
              <CardContent className="p-3 space-y-3">
                {post.caption && (
                  <p className="text-sm">{post.caption}</p>
                )}
                
                {/* Go to Deal Button - only if deal attached */}
                {post.deal && (
                  <Link to={`/student/deals/${post.deal.id}`}>
                    <Button variant="outline" size="sm" className="w-full gap-2">
                      <Tag className="h-4 w-4" />
                      View Deal
                      {post.deal.discount_percent
                        ? ` – ${post.deal.discount_percent}% off`
                        : post.deal.discount_amount
                        ? ` – £${post.deal.discount_amount} off`
                        : ""}
                      <ArrowRight className="h-4 w-4 ml-auto" />
                    </Button>
                  </Link>
                )}
                
                {/* Reaction Bar */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {EMOJI_OPTIONS.map(({ emoji }) => (
                      <Button
                        key={emoji}
                        variant="ghost"
                        size="sm"
                        className={`h-8 w-8 p-0 ${post.user_reaction === emoji ? "bg-primary/10" : ""}`}
                        onClick={() => handleReaction(post.id, emoji)}
                        disabled={reactingPostId === post.id}
                      >
                        {reactingPostId === post.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <span className="text-lg">{emoji}</span>
                        )}
                      </Button>
                    ))}
                  </div>
                  {post.reaction_count > 0 && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {post.reaction_count} student{post.reaction_count !== 1 ? "s" : ""} reacted
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <BottomNav />
    </div>
  );
}
