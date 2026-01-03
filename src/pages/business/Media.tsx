import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MerchantProfileHeader } from "@/components/business/MerchantProfileHeader";
import { MerchantMediaGrid } from "@/components/business/MerchantMediaGrid";
import { CreatePostDialog } from "@/components/business/CreatePostDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Grid3X3, Tag, Plus } from "lucide-react";

interface Deal {
  id: string;
  title: string;
  discount_percent: number | null;
  discount_amount: number | null;
}

interface BusinessInfo {
  id: string;
  city: string | null;
}

/**
 * Merchant Profile Media page (Instagram-style)
 * - Header with avatar and follower count
 * - Add Post button
 * - Tabs: Media | Deals
 * - Instagram-style post grid
 */
export default function MerchantMedia() {
  const [business, setBusiness] = useState<BusinessInfo | null>(null);
  const [activeDeals, setActiveDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("media");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Fetch business info
        const { data: businessData } = await supabase
          .from("business")
          .select("id, city")
          .eq("owner_user_id", user.id)
          .maybeSingle();

        if (businessData) {
          setBusiness(businessData);

          // Fetch active deals for this business
          const { data: dealsData } = await supabase
            .from("deal")
            .select("id, title, discount_percent, discount_amount")
            .eq("business_id", businessData.id)
            .eq("status", "active");

          setActiveDeals(dealsData || []);
        }
      } catch (error) {
        console.error("Error fetching business:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handlePostCreated = useCallback(() => {
    // Trigger grid refresh by incrementing key
    setRefreshKey((k) => k + 1);
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-6 p-4">
          <Skeleton className="h-20 w-20 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-1 p-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">No business found</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {/* DEBUG: Remove after confirming routing works */}
      <div className="bg-green-100 text-green-800 text-sm px-4 py-2 rounded-lg mb-4">
        Merchant Media Page Loaded ✅
      </div>

      {/* Instagram-style Header */}
      <MerchantProfileHeader businessId={business.id} />

      {/* Add Button */}
      <div className="flex justify-end px-4 py-2 border-b">
        <Button
          size="sm"
          onClick={() => setCreateDialogOpen(true)}
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Post
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full justify-center rounded-none border-b bg-transparent h-auto p-0">
          <TabsTrigger
            value="media"
            className="flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent py-3"
          >
            <Grid3X3 className="h-5 w-5" />
            <span className="sr-only">Media</span>
          </TabsTrigger>
          <TabsTrigger
            value="deals"
            className="flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent py-3"
          >
            <Tag className="h-5 w-5" />
            <span className="sr-only">Deals</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="media" className="mt-0">
          <MerchantMediaGrid key={refreshKey} businessId={business.id} />
        </TabsContent>

        <TabsContent value="deals" className="mt-0 p-4">
          <div className="text-center py-12">
            <Tag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              Deals are managed in the Deals section
            </p>
          </div>
        </TabsContent>
      </Tabs>

      {/* Create Post Dialog */}
      <CreatePostDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        businessId={business.id}
        businessCity={business.city || "Unknown"}
        activeDeals={activeDeals}
        onPostCreated={handlePostCreated}
      />
    </div>
  );
}
