import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function AdminEditBusiness() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");
  const [postcodePrefix, setPostcodePrefix] = useState("");
  const [postcodeArea, setPostcodeArea] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [category, setCategory] = useState("");
  const [avgTicketValue, setAvgTicketValue] = useState("");
  const [avgDiscountPercent, setAvgDiscountPercent] = useState("");

  useEffect(() => {
    if (id) {
      loadBusiness();
    }
  }, [id]);

  const loadBusiness = async () => {
    try {
      const { data, error } = await supabase
        .from("business")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;

      if (data) {
        setName(data.name || "");
        setAddress(data.address || "");
        setCity(data.city || "");
        setPostcode(data.postcode || "");
        setPostcodePrefix(data.postcode_prefix || "");
        setPostcodeArea(data.postcode_area || "");
        setPhoneNumber(data.phone_number || "");
        setWebsiteUrl(data.website_url || "");
        setCategory(data.category || "");
        setAvgTicketValue(data.avg_ticket_value?.toString() || "");
        setAvgDiscountPercent(data.avg_discount_percent?.toString() || "");
      }
    } catch (error: any) {
      console.error("Error loading business:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load business details",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { error } = await supabase
        .from("business")
        .update({
          name,
          address,
          city,
          postcode,
          postcode_prefix: postcodePrefix,
          postcode_area: postcodeArea,
          phone_number: phoneNumber || null,
          website_url: websiteUrl || null,
          category: category || null,
          avg_ticket_value: avgTicketValue ? parseFloat(avgTicketValue) : null,
          avg_discount_percent: avgDiscountPercent ? parseFloat(avgDiscountPercent) : null,
        })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Business updated successfully",
      });
      navigate("/admin/businesses");
    } catch (error: any) {
      console.error("Error updating business:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update business",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center gap-4">
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/businesses">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Businesses
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Edit Business</h1>
            <p className="text-muted-foreground">Update business information</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Business Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Business Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  placeholder="e.g., Food, Hair & Beauty"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="postcode">Postcode</Label>
                  <Input
                    id="postcode"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="postcodePrefix">Postcode Prefix</Label>
                  <Input
                    id="postcodePrefix"
                    placeholder="e.g., CB"
                    value={postcodePrefix}
                    onChange={(e) => setPostcodePrefix(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="postcodeArea">Postcode Area</Label>
                  <Input
                    id="postcodeArea"
                    placeholder="e.g., CB1"
                    value={postcodeArea}
                    onChange={(e) => setPostcodeArea(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="websiteUrl">Website URL</Label>
                <Input
                  id="websiteUrl"
                  type="url"
                  placeholder="https://example.com"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="avgTicketValue">Avg. Ticket Value (£)</Label>
                  <Input
                    id="avgTicketValue"
                    type="number"
                    step="0.01"
                    placeholder="10.00"
                    value={avgTicketValue}
                    onChange={(e) => setAvgTicketValue(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="avgDiscountPercent">Avg. Discount (%)</Label>
                  <Input
                    id="avgDiscountPercent"
                    type="number"
                    step="0.01"
                    placeholder="20"
                    value={avgDiscountPercent}
                    onChange={(e) => setAvgDiscountPercent(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/admin/businesses")}
                >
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
