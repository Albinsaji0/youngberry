import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MerchantProfileHeader } from "@/components/business/MerchantProfileHeader";
import { MerchantMediaGrid } from "@/components/business/MerchantMediaGrid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Grid3X3, Tag } from "lucide-react";

/**
 * Merchant Profile Media page (Instagram-style)
 * - Header with avatar and follower count
 * - Tabs: Media | Deals
 * - Instagram-style post grid
 */
export default function MerchantMedia() {
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("media");

  useEffect(() => {
    const fetchBusiness = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: businessData } = await supabase
          .from("business")
          .select("id")
          .eq("owner_user_id", user.id)
          .single();

        if (businessData) {
          setBusinessId(businessData.id);
        }
      } catch (error) {
        console.error("Error fetching business:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBusiness();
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

  if (!businessId) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">No business found</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {/* Instagram-style Header */}
      <MerchantProfileHeader businessId={businessId} />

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
          <MerchantMediaGrid businessId={businessId} />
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
    </div>
  );
}
