import { useState, useEffect } from "react";
import { useOutletContext, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { OpeningHoursEditor } from "@/components/business/OpeningHoursEditor";
import { Loader2, Upload, CheckCircle, X, LogOut, FileText, Shield, Gift, UtensilsCrossed } from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface Business {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  postcode: string | null;
  postcode_area: string | null;
  logo_url: string | null;
  banner_url: string | null;
  main_image_url: string | null;
  gallery_image_urls: string[] | null;
  category: string | null;
  tags: string[] | null;
  phone_number: string | null;
  website_url: string | null;
  latitude: number | null;
  longitude: number | null;
  avg_ticket_value: number | null;
  avg_discount_percent: number | null;
  opening_hours: any;
  is_verified: boolean;
  supports_orders: boolean;
  loyalty_enabled: boolean;
  loyalty_stamps_required: number;
  loyalty_stamps_per_visit: number;
  loyalty_reward_description: string | null;
}

const CATEGORIES = [
  { value: "Food", label: "Food & Drink" },
  { value: "Coffee", label: "Coffee Shop" },
  { value: "Hair & Beauty", label: "Hair & Beauty" },
  { value: "Entertainment", label: "Entertainment" },
  { value: "Groceries", label: "Groceries" },
  { value: "Tech", label: "Tech & Electronics" },
  { value: "Other", label: "Other" },
];

export default function BusinessSettings() {
  const { business: contextBusiness } = useOutletContext<{ business: Business }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [business, setBusiness] = useState<Business | null>(null);
  const [email, setEmail] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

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
      console.error("Error loading business:", error);
      toast({
        variant: "destructive",
        title: "Error loading business",
        description: error.message || "Please try again"
      });
    }
  };

  const handleLogout = async () => {
    try {
      // Track logout event
      import("@/lib/eventTracking").then(({ trackEvent }) => {
        trackEvent({
          eventType: "user_login",
          metadata: { action: "logout", role: "business" }
        });
      });

      await supabase.auth.signOut();
      sessionStorage.clear();
      
      toast({
        title: "Logged out",
        description: "See you next time!"
      });

      window.location.href = "/login";
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "Error",
        description: "Couldn't log out. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !business) return;

    // TODO: Production - Add file type validation (only images)
    // TODO: Production - Add file size limit (e.g., max 5MB)
    // TODO: Production - Add image dimension validation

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

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !business) return;

    setUploadingBanner(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/banner-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("business-logos")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("business-logos")
        .getPublicUrl(fileName);

      setBusiness({ ...business, banner_url: publicUrl });

      toast({
        title: "Banner uploaded",
        description: "Remember to save changes to update your profile.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: error.message,
      });
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleAddTag = () => {
    if (!business || !tagInput.trim()) return;
    const newTags = [...(business.tags || []), tagInput.trim()];
    setBusiness({ ...business, tags: newTags });
    setTagInput("");
  };

  const handleRemoveTag = (index: number) => {
    if (!business) return;
    const newTags = business.tags?.filter((_, i) => i !== index) || [];
    setBusiness({ ...business, tags: newTags });
  };

  const handleSave = async () => {
    if (!business) return;

    setSaving(true);
    try {
      // Determine feature flags based on category
      const supportsOrders = business.category === "Food" || business.category === "Coffee";
      const supportsBookings = business.category === "Hair & Beauty";

        const { error } = await supabase
        .from("business")
        .update({
          name: business.name,
          address: business.address,
          city: business.city,
          postcode: business.postcode,
          postcode_area: business.postcode_area,
          logo_url: business.logo_url,
          banner_url: business.banner_url,
          main_image_url: business.main_image_url,
          gallery_image_urls: business.gallery_image_urls,
          category: business.category,
          tags: business.tags,
          supports_orders: supportsOrders,
          supports_bookings: supportsBookings,
          phone_number: business.phone_number,
          website_url: business.website_url,
          latitude: business.latitude,
          longitude: business.longitude,
          avg_ticket_value: business.avg_ticket_value,
          avg_discount_percent: business.avg_discount_percent,
          opening_hours: business.opening_hours,
          loyalty_enabled: business.loyalty_enabled,
          loyalty_stamps_required: business.loyalty_stamps_required,
          loyalty_stamps_per_visit: business.loyalty_stamps_per_visit,
          loyalty_reward_description: business.loyalty_reward_description,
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your business profile and account</p>
        </div>
        {business.is_verified && (
          <Badge variant="secondary" className="gap-1">
            <CheckCircle className="h-3 w-3" />
            Verified on Youngberry
          </Badge>
        )}
      </div>

      <div className="space-y-6">
        {/* Business Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Business Profile</CardTitle>
            <CardDescription>Information visible to students</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Banner */}
            <div>
              <Label>Banner Image (Optional)</Label>
              {business.banner_url && (
                <div className="mt-2 mb-3 relative aspect-[3/1] w-full rounded-lg overflow-hidden">
                  <img
                    src={business.banner_url}
                    alt="Banner"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="flex items-center gap-2">
                <Input
                  id="banner-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBannerUpload}
                  disabled={uploadingBanner}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById("banner-upload")?.click()}
                  disabled={uploadingBanner}
                >
                  {uploadingBanner ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                  Upload Banner
                </Button>
                {business.banner_url && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setBusiness({ ...business, banner_url: null })}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>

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

            {/* Main Hero Image */}
            <div>
              <Label>Main Hero Image</Label>
              <p className="text-sm text-muted-foreground mb-2">
                Main image shown at top of your deals (1200x600 recommended)
              </p>
              {business.main_image_url && (
                <div className="mt-2 mb-3 relative aspect-[2/1] w-full rounded-lg overflow-hidden">
                  <img
                    src={business.main_image_url}
                    alt="Main hero"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="flex items-center gap-2">
                <Input
                  id="main-image-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file || !business) return;

                    setUploading(true);
                    try {
                      const { data: { user } } = await supabase.auth.getUser();
                      if (!user) throw new Error("Not authenticated");

                      const fileExt = file.name.split(".").pop();
                      const fileName = `${user.id}/main-${Date.now()}.${fileExt}`;

                      const { error: uploadError } = await supabase.storage
                        .from("business-logos")
                        .upload(fileName, file, { upsert: true });

                      if (uploadError) throw uploadError;

                      const { data: { publicUrl } } = supabase.storage
                        .from("business-logos")
                        .getPublicUrl(fileName);

                      setBusiness({ ...business, main_image_url: publicUrl });

                      toast({
                        title: "Main image uploaded",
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
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById("main-image-upload")?.click()}
                  disabled={uploading}
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                  Upload Main Image
                </Button>
                {business.main_image_url && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setBusiness({ ...business, main_image_url: null })}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>

            {/* Gallery Images */}
            <div>
              <Label>Gallery Images</Label>
              <p className="text-sm text-muted-foreground mb-2">
                Additional images showcasing your business
              </p>
              {business.gallery_image_urls && business.gallery_image_urls.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {business.gallery_image_urls.map((url, idx) => (
                    <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                      <img src={url} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                      <Button
                        size="sm"
                        variant="destructive"
                        className="absolute top-1 right-1 h-6 w-6 p-0"
                        onClick={() => {
                          const newGallery = business.gallery_image_urls?.filter((_, i) => i !== idx) || [];
                          setBusiness({ ...business, gallery_image_urls: newGallery });
                        }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2">
                <Input
                  id="gallery-upload"
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length === 0 || !business) return;

                    setUploading(true);
                    try {
                      const { data: { user } } = await supabase.auth.getUser();
                      if (!user) throw new Error("Not authenticated");

                      const uploadedUrls: string[] = [];
                      
                      for (const file of files) {
                        const fileExt = file.name.split(".").pop();
                        const fileName = `${user.id}/gallery-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;

                        const { error: uploadError } = await supabase.storage
                          .from("business-logos")
                          .upload(fileName, file, { upsert: true });

                        if (uploadError) throw uploadError;

                        const { data: { publicUrl } } = supabase.storage
                          .from("business-logos")
                          .getPublicUrl(fileName);

                        uploadedUrls.push(publicUrl);
                      }

                      setBusiness({ 
                        ...business, 
                        gallery_image_urls: [...(business.gallery_image_urls || []), ...uploadedUrls] 
                      });

                      toast({
                        title: "Gallery images uploaded",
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
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById("gallery-upload")?.click()}
                  disabled={uploading}
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                  Add Gallery Images
                </Button>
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

            {/* Tags */}
            <div className="space-y-3">
              <Label htmlFor="tags">Tags</Label>
              <p className="text-sm text-muted-foreground">
                Add tags to help students find you (e.g., "Vegan", "Coffee", "Student night")
              </p>
              <div className="flex gap-2">
                <Input
                  id="tags"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="Type a tag and press Enter"
                />
                <Button type="button" variant="outline" onClick={handleAddTag}>
                  Add
                </Button>
              </div>
              {business.tags && business.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {business.tags.map((tag, index) => (
                    <Badge key={index} variant="secondary" className="gap-1">
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(index)}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Address */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Address</Label>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="address">Street Address</Label>
                  <Input
                    id="address"
                    value={business.address || ""}
                    onChange={(e) => setBusiness({ ...business, address: e.target.value })}
                    placeholder="123 Main Street"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={business.city || ""}
                      onChange={(e) => setBusiness({ ...business, city: e.target.value })}
                      placeholder="Cambridge"
                    />
                  </div>
                  <div>
                    <Label htmlFor="postcode">Postcode</Label>
                    <Input
                      id="postcode"
                      value={business.postcode || ""}
                      onChange={(e) => setBusiness({ ...business, postcode: e.target.value.toUpperCase() })}
                      placeholder="CB1 1AA"
                      maxLength={10}
                    />
                  </div>
                </div>
              </div>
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
                First part of your postcode (e.g., CB1, SW1A) - used for student proximity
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
          </CardContent>
        </Card>

        {/* Opening Hours */}
        <OpeningHoursEditor
          value={business.opening_hours}
          onChange={(hours) => setBusiness({ ...business, opening_hours: hours })}
        />

        {/* Food Ordering Settings - Only for food merchants */}
        {(business.category === "Food" || business.category === "Coffee" || business.supports_orders) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UtensilsCrossed className="h-5 w-5" />
                Food Ordering
              </CardTitle>
              <CardDescription>
                Control how students can order from your menu
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Menu & Ordering Enabled</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically enabled for Food & Coffee categories
                  </p>
                </div>
                <Badge variant={business.supports_orders ? "default" : "secondary"}>
                  {business.supports_orders ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <p className="text-sm font-medium">What students see:</p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Your menu appears in the "Menu" tab on deal pages</li>
                  <li>• Items marked as unavailable are greyed out</li>
                  <li>• Menu sections are grouped as you define them</li>
                </ul>
              </div>

              <div className="pt-2 border-t">
                <p className="text-sm text-muted-foreground">
                  To manage your menu items, go to the <strong>Menu</strong> tab in the navigation.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Loyalty / Stamps */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5" />
              Loyalty / Stamps
            </CardTitle>
            <CardDescription>
              Reward returning customers with a stamp card program
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="loyalty-toggle">Enable Loyalty Program</Label>
                <p className="text-sm text-muted-foreground">
                  Students earn stamps when they redeem offers at your business
                </p>
              </div>
              <Switch
                id="loyalty-toggle"
                checked={business.loyalty_enabled}
                onCheckedChange={(checked) => setBusiness({ ...business, loyalty_enabled: checked })}
              />
            </div>

            {business.loyalty_enabled && (
              <div className="space-y-4 pt-4 border-t">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="stamps_target">Stamps to earn reward</Label>
                    <Input
                      id="stamps_target"
                      type="number"
                      min="1"
                      value={business.loyalty_stamps_required}
                      onChange={(e) => setBusiness({ 
                        ...business, 
                        loyalty_stamps_required: Math.max(1, parseInt(e.target.value) || 1) 
                      })}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Number of stamps needed to claim a reward
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="stamps_per_visit">Stamps per visit</Label>
                    <Input
                      id="stamps_per_visit"
                      type="number"
                      min="1"
                      value={business.loyalty_stamps_per_visit}
                      onChange={(e) => setBusiness({ 
                        ...business, 
                        loyalty_stamps_per_visit: Math.max(1, parseInt(e.target.value) || 1) 
                      })}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Stamps earned each time a student redeems an offer
                    </p>
                  </div>
                </div>
                <div>
                  <Label htmlFor="reward_description">Reward description</Label>
                  <Input
                    id="reward_description"
                    value={business.loyalty_reward_description || ""}
                    onChange={(e) => setBusiness({ ...business, loyalty_reward_description: e.target.value || null })}
                    placeholder="e.g. Free main course, £10 off your bill"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    What the student receives when they collect all stamps
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ROI Metrics */}
        <Card>
          <CardHeader>
            <CardTitle>ROI Metrics</CardTitle>
            <CardDescription>
              Used to estimate your revenue and student savings in the Insights dashboard
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="avg_ticket_value">Average spend per student (£)</Label>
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
              <Label htmlFor="avg_discount_percent">Typical discount (%)</Label>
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
          </CardContent>
        </Card>

        {/* Save Button */}
        <Button onClick={handleSave} disabled={saving} className="w-full" size="lg">
          {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          Save Profile
        </Button>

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

        {/* Legal & Account Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Legal & Account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/legal/terms">
                <FileText className="h-4 w-4 mr-2" />
                Terms & Conditions
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/legal/privacy">
                <FileText className="h-4 w-4 mr-2" />
                Privacy Policy
              </Link>
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Log Out
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
