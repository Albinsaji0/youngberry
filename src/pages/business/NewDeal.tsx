import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";

export default function NewDeal() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [isBoosted, setIsBoosted] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const categories = ["Food", "Entertainment", "Groceries", "Hair & Beauty", "Tech", "Travel"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Look up business by owner_user_id
      let { data: businessData } = await supabase
        .from("business")
        .select("id")
        .eq("owner_user_id", user.id)
        .maybeSingle();

      // Auto-create business if it doesn't exist
      if (!businessData) {
        const { data: newBusiness, error: createError } = await supabase
          .from("business")
          .insert({
            owner_user_id: user.id,
            name: "My Business",
            address: "",
            city: "",
            postcode: "",
            postcode_prefix: "",
          })
          .select("id")
          .single();

        if (createError) throw createError;
        businessData = newBusiness;
      }

      const { error } = await supabase.from("deal").insert({
        business_id: businessData.id,
        title,
        description,
        category,
        is_boosted: isBoosted,
      });

      if (error) throw error;

      toast({ title: "Deal created successfully!" });
      navigate("/business/dashboard");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to create deal",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <Card>
          <CardHeader>
            <CardTitle>Create New Deal</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., 20% OFF all items"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe your deal..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select value={category} onValueChange={setCategory} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="boosted"
                  checked={isBoosted}
                  onCheckedChange={(checked) => setIsBoosted(checked as boolean)}
                />
                <Label htmlFor="boosted" className="cursor-pointer">
                  Boosted (featured placement)
                </Label>
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={loading}>
                  {loading ? "Creating..." : "Create Deal"}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate("/business/dashboard")}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
