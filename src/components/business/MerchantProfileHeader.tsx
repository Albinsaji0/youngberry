import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Store } from "lucide-react";

interface MerchantProfileHeaderProps {
  businessId: string;
}

interface BusinessInfo {
  id: string;
  name: string;
  logo_url: string | null;
  main_image_url: string | null;
  category: string;
}

/**
 * Instagram-style merchant profile header
 * - Left: circular avatar
 * - Right: follower count
 * - Below: business name
 */
export function MerchantProfileHeader({ businessId }: MerchantProfileHeaderProps) {
  const [business, setBusiness] = useState<BusinessInfo | null>(null);
  const [followersCount, setFollowersCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!businessId) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch business info and follower count in parallel
        const [businessResult, followersResult] = await Promise.all([
          supabase
            .from("business")
            .select("id, name, logo_url, main_image_url, category")
            .eq("id", businessId)
            .single(),
          supabase
            .from("business_follow")
            .select("id", { count: "exact", head: true })
            .eq("business_id", businessId),
        ]);

        if (businessResult.data) {
          setBusiness(businessResult.data);
        }

        setFollowersCount(followersResult.count ?? 0);
      } catch (error) {
        console.error("Error fetching merchant profile:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [businessId]);

  if (loading) {
    return (
      <div className="flex items-center gap-6 p-4">
        <Skeleton className="h-20 w-20 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
    );
  }

  if (!business) {
    return null;
  }

  const avatarUrl = business.logo_url || business.main_image_url;

  return (
    <div className="p-4 border-b">
      <div className="flex items-center gap-6">
        {/* Profile Avatar */}
        <Avatar className="h-20 w-20 border-2 border-border">
          <AvatarImage src={avatarUrl || undefined} alt={business.name} />
          <AvatarFallback className="bg-muted">
            <Store className="h-8 w-8 text-muted-foreground" />
          </AvatarFallback>
        </Avatar>

        {/* Stats */}
        <div className="flex-1">
          <div className="flex items-center gap-8">
            <div className="text-center">
              <p className="text-2xl font-bold">{followersCount}</p>
              <p className="text-sm text-muted-foreground">Followers</p>
            </div>
          </div>
        </div>
      </div>

      {/* Business Name */}
      <div className="mt-4">
        <h1 className="text-lg font-semibold">{business.name}</h1>
        <p className="text-sm text-muted-foreground capitalize">{business.category}</p>
      </div>
    </div>
  );
}
