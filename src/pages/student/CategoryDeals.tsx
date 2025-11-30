import { BottomNav } from "@/components/student/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Loader2, ArrowLeft, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Deal {
  id: string;
  title: string;
  description: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  image_url: string | null;
  category: string;
  business: {
    name: string;
  };
}

export default function CategoryDeals() {
  const { category } = useParams<{ category: string }>();
  const navigate = useNavigate();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (category) {
      fetchDeals();
    }
  }, [category]);

  const fetchDeals = async () => {
    try {
      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from('deal')
        .select(`
          id,
          title,
          description,
          discount_percent,
          discount_amount,
          image_url,
          category,
          business:business_id (
            name
          )
        `)
        .eq('status', 'active')
        .eq('category', decodeURIComponent(category!))
        .or(`start_date.is.null,start_date.lte.${now}`)
        .or(`end_date.is.null,end_date.gte.${now}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setDeals(data as Deal[]);
    } catch (error) {
      console.error('Error fetching deals:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDiscountText = (deal: Deal) => {
    if (deal.discount_percent) {
      return `${deal.discount_percent}% OFF`;
    }
    if (deal.discount_amount) {
      return `£${deal.discount_amount} OFF`;
    }
    return 'DEAL';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/student/categories')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold">{decodeURIComponent(category!)}</h1>
        </div>

        {deals.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">
            No deals available in this category at the moment.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {deals.map((deal) => (
              <Link 
                to={`/student/deals/${deal.id}`} 
                key={deal.id}
                className="block"
              >
                <Card className="transition-all hover:shadow-lg cursor-pointer h-full overflow-hidden flex flex-col">
                  {/* Fixed aspect ratio image area */}
                  <div className="aspect-[16/9] w-full overflow-hidden bg-muted relative">
                    {deal.image_url ? (
                      <img
                        src={deal.image_url}
                        alt={deal.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-muted">
                        <ShoppingBag className="h-12 w-12 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>

                  {/* Content area with fixed structure */}
                  <CardContent className="p-3 flex-1 flex flex-col gap-2">
                    {/* Title - fixed 2 lines */}
                    <h3 className="font-semibold text-sm line-clamp-2 min-h-[40px]">
                      {deal.title}
                    </h3>

                    {/* Business name */}
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {deal.business?.name}
                    </p>

                    {/* Bottom row: discount badge */}
                    <div className="flex items-center justify-between mt-auto pt-1">
                      <Badge variant="secondary" className="text-xs font-bold min-h-[24px]">
                        {getDiscountText(deal)}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
