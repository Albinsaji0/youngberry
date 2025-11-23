import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/student/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, Bell } from "lucide-react";

interface Deal {
  id: string;
  title: string;
  description: string;
  category: string;
  is_boosted: boolean;
  business: {
    name: string;
  };
}

export default function StudentHome() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = ["Food", "Entertainment", "Groceries", "Hair & Beauty", "Tech", "Travel"];

  useEffect(() => {
    loadDeals();
  }, []);

  const loadDeals = async () => {
    const { data, error } = await supabase
      .from("deal")
      .select(`
        *,
        business:business_id (
          name
        )
      `);

    if (data) {
      setDeals(data as any);
    }
  };

  const boostedDeals = deals.filter((d) => d.is_boosted);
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
