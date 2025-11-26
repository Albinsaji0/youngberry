import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Upload } from "lucide-react";

interface Business {
  id: string;
  name: string;
  address: string | null;
  postcode_area: string | null;
  logo_url: string | null;
  category: string | null;
  phone_number: string | null;
  website_url: string | null;
  latitude: number | null;
  longitude: number | null;
  avg_ticket_value: number | null;
  avg_discount_percent: number | null;
}

const CATEGORIES = [
  { value: "food", label: "Food & Drink" },
  { value: "salon", label: "Salon / Hair / Beauty" },
  { value: "barber", label: "Barbershop" },
  { value: "other", label: "Other" },
];

export default function BusinessSettings() {
  const { business: contextBusiness } = useOutletContext<{ business: Business }>();
  const { toast } = useToast();
  const [business, setBusiness] = useState<Business | null>(null);
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadUser();
    if (contextBusiness) {
      loadFullBusiness();
    }
  }, [contextBusiness]);

  const loadUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setEmail(user.email || "");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading user",
        description: error.message,
      });
    }
  };

  const loadFullBusiness = async () => {
    try {
      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("*")
        .eq("id", contextBusiness.id)
        .single();

      if (businessError) throw businessError;
      setBusiness(businessData);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading business",
        description: error.message,
      });
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !business) return;

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("business-logos")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("business-logos")
        .getPublicUrl(fileName);

      setBusiness({ ...business, logo_url: publicUrl });

      toast({
        title: "Logo uploaded",
        description: "Remember to save changes to update your profile.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: error.message,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!business) return;

    setSaving(true);
    try {
      // Determine feature flags based on category
      const supportsOrders = business.category === "food";
      const supportsBookings = business.category === "salon" || business.category === "barber";

      const { error } = await supabase
        .from("business")
        .update({
          name: business.name,
          address: business.address,
          postcode_area: business.postcode_area,
          logo_url: business.logo_url,
          category: business.category,
          supports_orders: supportsOrders,
          supports_bookings: supportsBookings,
          phone_number: business.phone_number,
          website_url: business.website_url,
          latitude: business.latitude,
          longitude: business.longitude,
          avg_ticket_value: business.avg_ticket_value,
          avg_discount_percent: business.avg_discount_percent,
        })
        .eq("id", business.id);

      if (error) throw error;

      toast({
        title: "Profile updated",
        description: "Your business profile has been saved successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Save failed",
        description: error.message,
      });
    } finally {
      setSaving(false);
    }
  };

  if (!business) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your business profile and account</p>
      </div>

      <div className="space-y-6">
        {/* Business Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Business Profile</CardTitle>
            <CardDescription>Information visible to students</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Logo */}
            <div>
              <Label>Logo</Label>
              <div className="flex items-center gap-4 mt-2">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={business.logo_url || ""} />
                  <AvatarFallback>{business.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <Input
                    id="logo-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                    disabled={uploading}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById("logo-upload")?.click()}
                    disabled={uploading}
                  >
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                    Upload Logo
                  </Button>
                </div>
              </div>
            </div>

            {/* Business Name */}
            <div>
              <Label htmlFor="name">Business Name</Label>
              <Input
                id="name"
                value={business.name}
                onChange={(e) => setBusiness({ ...business, name: e.target.value })}
              />
            </div>

            {/* Category */}
            <div>
              <Label htmlFor="category">Category</Label>
              <Select
                value={business.category || ""}
                onValueChange={(value) => setBusiness({ ...business, category: value })}
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Address */}
            <div>
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={business.address || ""}
                onChange={(e) => setBusiness({ ...business, address: e.target.value })}
                placeholder="123 Main Street, Cambridge"
              />
            </div>

            {/* Postcode Area */}
            <div>
              <Label htmlFor="postcode_area">Postcode Area</Label>
              <Input
                id="postcode_area"
                value={business.postcode_area || ""}
                onChange={(e) => setBusiness({ ...business, postcode_area: e.target.value.toUpperCase() })}
                placeholder="CB1"
                maxLength={10}
              />
              <p className="text-sm text-muted-foreground mt-1">
                First part of your postcode (e.g., CB1, SW1A)
              </p>
            </div>

            {/* Phone Number */}
            <div>
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                value={business.phone_number || ""}
                onChange={(e) => setBusiness({ ...business, phone_number: e.target.value })}
                placeholder="+44 20 1234 5678"
              />
            </div>

            {/* Website */}
            <div>
              <Label htmlFor="website">Website URL</Label>
              <Input
                id="website"
                type="url"
                value={business.website_url || ""}
                onChange={(e) => setBusiness({ ...business, website_url: e.target.value })}
                placeholder="https://www.example.com"
              />
            </div>

            {/* Location for map & distance */}
            <div className="space-y-3">
              <div>
                <Label className="text-base font-semibold">Location Coordinates</Label>
                <p className="text-sm text-muted-foreground">Used to show your deals to students near your shop</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="any"
                    value={business.latitude ?? ""}
                    onChange={(e) => setBusiness({ ...business, latitude: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="51.5074"
                  />
                </div>
                <div>
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="any"
                    value={business.longitude ?? ""}
                    onChange={(e) => setBusiness({ ...business, longitude: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="-0.1278"
                  />
                </div>
              </div>
              {((business.latitude && !business.longitude) || (!business.latitude && business.longitude)) && (
                <p className="text-sm text-amber-600">Both latitude and longitude should be filled in together</p>
              )}
            </div>

            {/* ROI Settings */}
            <div className="space-y-3 pt-4 border-t">
              <div>
                <Label className="text-base font-semibold">ROI Metrics</Label>
                <p className="text-sm text-muted-foreground">
                  Used to estimate your revenue and student savings in the Insights dashboard
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="avg_ticket_value">Average spend per Youngberry student (£)</Label>
                  <Input
                    id="avg_ticket_value"
                    type="number"
                    step="0.01"
                    min="0"
                    value={business.avg_ticket_value ?? ""}
                    onChange={(e) => setBusiness({ ...business, avg_ticket_value: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="15.00"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Average amount a student spends per visit
                  </p>
                </div>
                <div>
                  <Label htmlFor="avg_discount_percent">Typical discount for Youngberry students (%)</Label>
                  <Input
                    id="avg_discount_percent"
                    type="number"
                    step="1"
                    min="0"
                    max="100"
                    value={business.avg_discount_percent ?? ""}
                    onChange={(e) => setBusiness({ ...business, avg_discount_percent: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="10"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Percentage discount you typically offer
                  </p>
                </div>
              </div>
            </div>

            <Button onClick={handleSave} disabled={saving} className="w-full">
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Save Profile
            </Button>
          </CardContent>
        </Card>

        {/* Account */}
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Manage your account settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input value={email} disabled className="bg-muted" />
              <p className="text-sm text-muted-foreground mt-1">
                Contact support to change your email address
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
