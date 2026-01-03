import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/student/BottomNav";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ArrowLeft, BadgeCheck, Grid3X3, Tag, RefreshCw } from "lucide-react";
import { useBusinessProfileSummary } from "@/hooks/useBusinessProfileSummary";
import { useFollowBusiness } from "@/hooks/useFollowBusiness";
import { useBusinessPosts } from "@/hooks/useBusinessPosts";
import { useBusinessDeals } from "@/hooks/useBusinessDeals";
import { PostTile } from "@/components/business/PostTile";
import { supabase } from "@/integrations/supabase/client";

export default function BusinessProfile() {
  const { businessId } = useParams<{ businessId: string }>();
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | undefined>();
  const [activeTab, setActiveTab] = useState<"posts" | "deals">("posts");
  const [postsLoaded, setPostsLoaded] = useState(false);
  const [dealsLoaded, setDealsLoaded] = useState(false);

  // Fetch current user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id);
    });
  }, []);

  // Hooks
  const { data: profile, loading: profileLoading, error: profileError } = 
    useBusinessProfileSummary(businessId, userId);
  const { isFollowing, followersCount, toggle: toggleFollow, loading: followLoading } = 
    useFollowBusiness(userId, businessId);
  const posts = useBusinessPosts(businessId);
  const deals = useBusinessDeals(businessId);

  // Lazy load tabs
  useEffect(() => {
    if (activeTab === "posts" && !postsLoaded && businessId) {
      posts.refresh();
      setPostsLoaded(true);
    } else if (activeTab === "deals" && !dealsLoaded && businessId) {
      deals.refresh();
      setDealsLoaded(true);
    }
  }, [activeTab, businessId, postsLoaded, dealsLoaded]);

  const handlePostClick = (postId: string) => {
    navigate(`/student/posts/${postId}`);
  };

  const handleDealClick = (dealId: string) => {
    navigate(`/student/deals/${dealId}`);
  };

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop - clientHeight < 200) {
      if (activeTab === "posts" && posts.hasMore && !posts.loading) {
        posts.loadMore();
      } else if (activeTab === "deals" && deals.hasMore && !deals.loading) {
        deals.loadMore();
      }
    }
  }, [activeTab, posts, deals]);

  // Get deal image with priority
  const getDealImage = (deal: typeof deals.items[0]) => {
    return deal.deal_image_url || deal.image_url || deal.business?.main_image_url || null;
  };

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-lg mx-auto px-4 py-4">
          <Skeleton className="h-8 w-8 rounded-full mb-4" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (profileError || !profile) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-lg mx-auto px-4 py-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <EmptyState
            icon={Grid3X3}
            title="Business not found"
            description="This business doesn't exist or has been removed."
            action={{
              label: "Go back",
              onClick: () => navigate(-1),
            }}
          />
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20" onScroll={handleScroll}>
      {/* Header - Fixed */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold truncate">{profile.name}</h1>
        </div>
      </header>

      {/* Cover/Hero Image */}
      <div className="max-w-lg mx-auto">
        <div className="relative h-40 bg-muted">
          {profile.main_image_url ? (
            <img
              src={profile.main_image_url}
              alt={`${profile.name} cover`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/20 to-primary/5" />
          )}
          {/* Gradient overlay for text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
        </div>
      </div>

      {/* Profile Header - Overlapping avatar */}
      <div className="max-w-lg mx-auto px-4 -mt-10 relative z-10">
        <div className="flex items-end gap-4">
          {/* Avatar - overlaps cover */}
          {profile.logo_url ? (
            <img
              src={profile.logo_url}
              alt={profile.name}
              className="h-20 w-20 rounded-full object-cover border-4 border-background shadow-lg"
            />
          ) : (
            <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center border-4 border-background shadow-lg">
              <span className="text-2xl font-bold text-primary">
                {profile.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          {/* Follow Button - aligned right */}
          <div className="flex-1 flex justify-end pb-1">
            <Button
              variant={isFollowing ? "outline" : "default"}
              size="sm"
              onClick={toggleFollow}
              disabled={followLoading || !userId}
            >
              {followLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : isFollowing ? (
                "Following"
              ) : (
                "Follow"
              )}
            </Button>
          </div>
        </div>

        {/* Info below avatar */}
        <div className="mt-3 pb-4">
          <div className="flex items-center gap-1.5">
            <h2 className="text-lg font-semibold truncate">{profile.name}</h2>
            {profile.is_verified && (
              <BadgeCheck className="h-5 w-5 text-primary flex-shrink-0" />
            )}
          </div>
          
          {(profile.city || profile.postcode_area) && (
            <p className="text-sm text-muted-foreground">
              {[profile.city, profile.postcode_area].filter(Boolean).join(" • ")}
            </p>
          )}

          <p className="text-sm text-muted-foreground mt-1">
            <span className="font-semibold text-foreground">{followersCount}</span> followers
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "posts" | "deals")}>
        <TabsList className="w-full max-w-lg mx-auto grid grid-cols-2 rounded-none border-b bg-transparent h-auto p-0">
          <TabsTrigger 
            value="posts" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3"
          >
            <Grid3X3 className="h-4 w-4 mr-2" />
            Posts
          </TabsTrigger>
          <TabsTrigger 
            value="deals"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3"
          >
            <Tag className="h-4 w-4 mr-2" />
            Deals
          </TabsTrigger>
        </TabsList>

        {/* Posts Tab */}
        <TabsContent value="posts" className="mt-0">
          <div className="max-w-lg mx-auto">
            {posts.loading && posts.items.length === 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-0.5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-square" />
                ))}
              </div>
            ) : posts.items.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  icon={Grid3X3}
                  title="No posts yet"
                  description="This business hasn't posted anything yet."
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-0.5">
                  {posts.items.map((post) => (
                    <PostTile
                      key={post.id}
                      id={post.id}
                      mediaUrl={post.media_url}
                      mediaType={post.media_type}
                      onClick={handlePostClick}
                    />
                  ))}
                </div>
                {posts.loading && (
                  <div className="flex justify-center py-4">
                    <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                )}
              </>
            )}
          </div>
        </TabsContent>

        {/* Deals Tab */}
        <TabsContent value="deals" className="mt-0">
          <div className="max-w-lg mx-auto px-4 py-4">
            {deals.loading && deals.items.length === 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="aspect-[4/3] rounded-lg" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                ))}
              </div>
            ) : deals.items.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  icon={Tag}
                  title="No active deals"
                  description="This business doesn't have any active deals right now."
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {deals.items.map((deal) => (
                    <button
                      key={deal.id}
                      onClick={() => handleDealClick(deal.id)}
                      className="text-left group"
                    >
                      <div className="aspect-[4/3] rounded-lg overflow-hidden bg-muted mb-2">
                        {getDealImage(deal) ? (
                          <img
                            src={getDealImage(deal)!}
                            alt={deal.title}
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center bg-primary/10">
                            <Tag className="h-8 w-8 text-primary/50" />
                          </div>
                        )}
                      </div>
                      <h3 className="font-medium text-sm line-clamp-2">{deal.title}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {deal.discount_percent 
                          ? `${deal.discount_percent}% off` 
                          : deal.discount_amount 
                            ? `£${deal.discount_amount} off` 
                            : "Special offer"}
                      </p>
                    </button>
                  ))}
                </div>
                {deals.loading && (
                  <div className="flex justify-center py-4">
                    <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                )}
              </>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <BottomNav />
    </div>
  );
}
