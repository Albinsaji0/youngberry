import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/student/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, Bell } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Deal {
  id: string;
  title: string;
  description: string;
  category: string;
  is_boosted: boolean;
  boost_expires_at: string | null;
  business: {
    name: string;
    postcode_prefix: string | null;
  };
}

export default function StudentHome() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [areas, setAreas] = useState<string[]>([]);
  const [selectedArea, setSelectedArea] = useState<string>("");
  const { toast } = useToast();
  const categories = ["Food", "Entertainment", "Groceries", "Hair & Beauty", "Tech", "Travel"];

  useEffect(() => {
    loadAreasAndDeals();
  }, []);

  useEffect(() => {
    loadDeals();
  }, [selectedArea]);

  const loadAreasAndDeals = async () => {
    try {
      // Load distinct areas
      const { data: businessData, error } = await supabase
        .from("business")
        .select("postcode_prefix")
        .not("postcode_prefix", "is", null)
        .neq("postcode_prefix", "");

      if (error) {
        console.error("Failed to load areas:", error);
        toast({
          variant: "destructive",
          title: "Failed to load areas",
          description: error.message || "Please try again.",
        });
        return;
      }

      if (businessData) {
        const uniqueAreas = [...new Set(businessData.map((b) => b.postcode_prefix).filter(Boolean))] as string[];
        setAreas(uniqueAreas);
        if (uniqueAreas.length > 0 && !selectedArea) {
          setSelectedArea(uniqueAreas[0]);
        }
      }

      await loadDeals();
    } catch (err: any) {
      console.error("Unexpected error while loading areas and deals:", err);
      toast({
        variant: "destructive",
        title: "Error loading deals",
        description: "Something went wrong while loading nearby deals. Please try again.",
      });
    }
  };

  const loadDeals = async () => {
    try {
      let query = supabase
        .from("deal")
        .select(`
        *,
        business:business_id (
          name,
          postcode_prefix
        )
      `);

      // Filter by area if one is selected
      if (selectedArea) {
        const { data: businessesInArea, error: areaError } = await supabase
          .from("business")
          .select("id")
          .eq("postcode_prefix", selectedArea);

        if (areaError) {
          console.error("Failed to load businesses for area:", areaError);
          toast({
            variant: "destructive",
            title: "Failed to load deals",
            description: areaError.message || "Please try again.",
          });
          return;
        }

        if (businessesInArea) {
          const businessIds = businessesInArea.map((b) => b.id);
          if (businessIds.length === 0) {
            setDeals([]);
            return;
          }
          query = query.in("business_id", businessIds);
        }
      }

      const { data, error } = await query;

      if (error) {
        console.error("Failed to load deals:", error);
        toast({
          variant: "destructive",
          title: "Failed to load deals",
          description: error.message || "Please try again.",
        });
        setDeals([]);
        return;
      }

      // Sort deals: boosted first
      const sortedDeals = (data || []).sort((a: any, b: any) => {
        const aIsBoosted = a.is_boosted && a.boost_expires_at && new Date(a.boost_expires_at) > new Date();
        const bIsBoosted = b.is_boosted && b.boost_expires_at && new Date(b.boost_expires_at) > new Date();
        
        if (aIsBoosted && !bIsBoosted) return -1;
        if (!aIsBoosted && bIsBoosted) return 1;
        return 0;
      });

      setDeals(sortedDeals as any);
    } catch (err: any) {
      console.error("Unexpected error while loading deals:", err);
      toast({
        variant: "destructive",
        title: "Error loading deals",
        description: "Something went wrong while loading deals. Please try again.",
      });
    }
  };

  const boostedDeals = deals.filter((d) => 
    d.is_boosted && d.boost_expires_at && new Date(d.boost_expires_at) > new Date()
  );
  const filteredDeals = selectedCategory
    ? deals.filter((d) => d.category === selectedCategory)
    : deals;

  const dealsByCategory = categories.reduce((acc, cat) => {
    acc[cat] = filteredDeals.filter((d) => d.category === cat);
    return acc;
  }, {} as Record<string, Deal[]>);

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Top Bar */}
      <div className="bg-white border-b border-border sticky top-0 z-40">
        <div className="flex items-center justify-between p-4 max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold text-primary">Youngberry</h1>
          <div className="flex gap-3">
            <Heart className="h-6 w-6 text-muted-foreground" />
            <Bell className="h-6 w-6 text-muted-foreground" />
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Area Selector */}
        {areas.length > 0 && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Area</label>
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full px-3 py-2 border rounded-md bg-background"
            >
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        )}
        {/* Boosted Deals Carousel */}
        {boostedDeals.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Featured Deals</h2>
            <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
              {boostedDeals.map((deal) => (
                <Card key={deal.id} className="min-w-[280px] snap-start bg-gradient-to-br from-primary/10 to-primary/5">
                  <CardContent className="p-4">
                    <Badge className="mb-2">Boosted</Badge>
                    <h3 className="font-semibold text-lg">{deal.title}</h3>
                    <p className="text-sm text-muted-foreground mb-1">{deal.business?.name}</p>
                    <p className="text-sm">{deal.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Category Chips */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          <Badge
            variant={selectedCategory === null ? "default" : "outline"}
            className="cursor-pointer whitespace-nowrap"
            onClick={() => setSelectedCategory(null)}
          >
            All
          </Badge>
          {categories.map((cat) => (
            <Badge
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              className="cursor-pointer whitespace-nowrap"
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Badge>
          ))}
        </div>

        {/* Deals by Category */}
        {Object.entries(dealsByCategory).map(
          ([category, categoryDeals]) =>
            categoryDeals.length > 0 && (
              <div key={category} className="space-y-3">
                <h2 className="text-lg font-semibold">{category}</h2>
                <div className="grid gap-3">
                  {categoryDeals.map((deal) => (
                    <Card key={deal.id}>
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-semibold">{deal.business?.name}</h3>
                            <p className="text-sm font-medium text-primary">{deal.title}</p>
                            <p className="text-sm text-muted-foreground mt-1">{deal.description}</p>
                          </div>
                          <Badge variant="secondary" className="ml-2">
                            Student
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )
        )}

        {filteredDeals.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No deals available yet
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
