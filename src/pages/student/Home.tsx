import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { MapPin, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { NotificationBell } from "@/components/student/NotificationBell";
import { SearchTrigger } from "@/components/student/SearchTrigger";
import { SearchOverlay } from "@/components/student/SearchOverlay";
import { NotificationDrawer } from "@/components/student/NotificationDrawer";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { TrendingSection } from "@/components/student/TrendingSection";
import { PostCard } from "@/components/student/PostCard";
import { Card, CardContent } from "@/components/ui/card";
import { MomentSelector } from "@/components/student/MomentSelector";
import { ActiveMomentBanner } from "@/components/student/ActiveMomentBanner";
import { useMoment, Moment } from "@/hooks/useMoment";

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

// Map business categories to moments for prioritization
function getPostRelevanceScore(post: MerchantPost, moment: Moment | null): number {
  if (!moment) return 0;
  
  const caption = (post.caption || "").toLowerCase();
  const category = (post.category || "").toLowerCase();
  const businessName = (post.business?.name || "").toLowerCase();
  const dealTitle = (post.deal?.title || "").toLowerCase();
  
  const textToSearch = `${caption} ${category} ${businessName} ${dealTitle}`;
  
  // Check how many keywords match
  let matchCount = 0;
  for (const keyword of moment.keywords) {
    if (textToSearch.includes(keyword.toLowerCase())) {
      matchCount++;
    }
  }
  
  // Also check category directly for common mappings
  const categoryMomentMap: Record<string, string[]> = {
    "food": ["hungry"],
    "restaurant": ["hungry"],
    "coffee": ["coffee-boba"],
    "cafe": ["coffee-boba"],
    "boba": ["coffee-boba"],
    "bar": ["going-out"],
    "entertainment": ["going-out"],
    "nightlife": ["going-out"],
  };
  
  if (category && categoryMomentMap[category]?.includes(moment.id)) {
    matchCount += 2; // Extra weight for category match
  }
  
  return matchCount;
}

export default function StudentHome() {
  const [posts, setPosts] = useState<MerchantPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userCity, setUserCity] = useState<string | null>(null);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [reactingPostId, setReactingPostId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const { activeMoment, toggleMoment, setActiveMoment, getActiveMomentData } = useMoment();
  const activeMomentData = getActiveMomentData();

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
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${position.coords.latitude}&lon=${position.coords.longitude}&format=json`
          );
          const data = await response.json();
          const city = data.address?.city || data.address?.town || data.address?.village || "Cambridge";
          setUserCity(city);
        } catch (error) {
          console.error("Error reverse geocoding:", error);
          setUserCity("Cambridge");
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        setUserCity("Cambridge");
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

  // Sort posts based on active moment - relevant posts first
  const sortedPosts = useMemo(() => {
    if (!activeMomentData) return posts;
    
    return [...posts].sort((a, b) => {
      const scoreA = getPostRelevanceScore(a, activeMomentData);
      const scoreB = getPostRelevanceScore(b, activeMomentData);
      
      // Higher score = more relevant = comes first
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      
      // If same relevance, keep chronological order
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [posts, activeMomentData]);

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
        if (post?.user_reaction) {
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
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl font-bold text-foreground flex-shrink-0">Youngberry</h1>
            <SearchTrigger onClick={() => setSearchOpen(true)} className="flex-1 max-w-[200px]" />
            <div className="flex items-center gap-1 flex-shrink-0">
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
        
        {/* Moment Selector */}
        <div className="border-t border-blue-100 bg-blue-50 py-2">
          <MomentSelector 
            activeMoment={activeMoment} 
            onMomentToggle={toggleMoment} 
          />
        </div>
      </header>

      {/* Active Moment Banner */}
      {activeMomentData && (
        <ActiveMomentBanner 
          moment={activeMomentData} 
          onClear={() => setActiveMoment(null)} 
        />
      )}

      <NotificationDrawer 
        open={notificationDrawerOpen} 
        onOpenChange={setNotificationDrawerOpen}
      />

      {/* Search Overlay */}
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Feed */}
      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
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
        ) : sortedPosts.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No posts nearby"
            description={`No merchant posts in ${userCity || "your area"} yet. Check back soon!`}
          />
        ) : (
          sortedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onReaction={handleReaction}
              isReacting={reactingPostId === post.id}
            />
          ))
        )}
      </div>

      <BottomNav />
    </div>
  );
}
