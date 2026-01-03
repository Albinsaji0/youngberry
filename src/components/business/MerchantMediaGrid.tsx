import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PostTile } from "@/components/business/PostTile";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Image, RefreshCw, AlertCircle } from "lucide-react";

const PAGE_SIZE = 24;

interface PostTileData {
  id: string;
  media_url: string;
  media_type: string;
  created_at: string;
}

interface MerchantMediaGridProps {
  businessId: string;
}

/**
 * Instagram-style grid of merchant posts
 * - 2 cols mobile, 3 cols desktop
 * - Paginated (24 per page)
 * - Click opens post detail
 */
export function MerchantMediaGrid({ businessId }: MerchantMediaGridProps) {
  const navigate = useNavigate();
  const [items, setItems] = useState<PostTileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  
  const inFlightRef = useRef(false);
  const seenIdsRef = useRef(new Set<string>());

  const fetchPosts = useCallback(
    async (isRefresh: boolean) => {
      if (inFlightRef.current) return;

      inFlightRef.current = true;
      setLoading(true);
      setError(null);

      try {
        const offset = isRefresh ? 0 : items.length;

        const { data, error: fetchError } = await supabase
          .from("merchant_post")
          .select("id, media_url, media_type, created_at")
          .eq("business_id", businessId)
          .order("created_at", { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1);

        if (fetchError) throw new Error(fetchError.message);

        const newPosts = data ?? [];

        if (isRefresh) {
          seenIdsRef.current = new Set(newPosts.map((p) => p.id));
          setItems(newPosts);
        } else {
          const uniqueNewPosts = newPosts.filter((p) => {
            if (seenIdsRef.current.has(p.id)) return false;
            seenIdsRef.current.add(p.id);
            return true;
          });
          setItems((prev) => [...prev, ...uniqueNewPosts]);
        }

        setHasMore(newPosts.length === PAGE_SIZE);
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Failed to fetch posts"));
      } finally {
        setLoading(false);
        inFlightRef.current = false;
      }
    },
    [businessId, items.length]
  );

  useEffect(() => {
    if (businessId) {
      fetchPosts(true);
    }
  }, [businessId]);

  const handlePostClick = (postId: string) => {
    // Navigate to post detail (same as student view)
    navigate(`/student/posts/${postId}`);
  };

  const handleRetry = () => {
    fetchPosts(true);
  };

  const handleLoadMore = () => {
    if (hasMore && !loading) {
      fetchPosts(false);
    }
  };

  // Loading skeleton
  if (loading && items.length === 0) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-1">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton key={i} className="aspect-square w-full" />
        ))}
      </div>
    );
  }

  // Error state
  if (error && items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <p className="text-muted-foreground mb-4">Failed to load posts</p>
        <Button variant="outline" onClick={handleRetry}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Try Again
        </Button>
      </div>
    );
  }

  // Empty state
  if (!loading && items.length === 0) {
    return (
      <EmptyState
        icon={Image}
        title="No posts yet"
        description="Your posts will appear here"
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Instagram-style grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-1">
        {items.map((post) => (
          <PostTile
            key={post.id}
            id={post.id}
            mediaUrl={post.media_url}
            mediaType={post.media_type}
            onClick={handlePostClick}
          />
        ))}
      </div>

      {/* Load more */}
      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            onClick={handleLoadMore}
            disabled={loading}
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Loading...
              </>
            ) : (
              "Load More"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
