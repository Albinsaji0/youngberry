import { BottomNav } from "@/components/student/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

export default function StudentCategories() {
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('deal')
        .select('category')
        .eq('status', 'active');

      if (error) throw error;

      // Get distinct categories
      const uniqueCategories = Array.from(
        new Set(data.map(d => d.category).filter(Boolean))
      ).sort();

      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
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
        <h1 className="text-2xl font-bold mb-6">Categories</h1>
        {categories.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">
            No categories available at the moment.
          </p>
        ) : (
          <div className="grid gap-3">
            {categories.map((category) => (
              <Link key={category} to={`/student/categories/${encodeURIComponent(category)}`}>
                <Card className="cursor-pointer hover:border-primary transition-colors">
                  <CardContent className="p-4">
                    <h3 className="font-semibold">{category}</h3>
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
