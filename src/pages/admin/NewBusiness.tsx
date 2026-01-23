import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { linkLeadToBusiness } from "@/lib/outreach";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ArrowLeft, Info } from "lucide-react";

export default function NewBusiness() {
  const [searchParams] = useSearchParams();
  const leadId = searchParams.get("leadId");
  const prefilledName = searchParams.get("name") || "";
  const prefilledPostcode = searchParams.get("postcode") || "";
  const prefilledPhone = searchParams.get("phone") || "";
  const prefilledEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState(prefilledName);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState(prefilledPostcode);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [notes, setNotes] = useState(
    prefilledPhone ? `Phone: ${prefilledPhone}` : ""
  );
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create user account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
        },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error("Failed to create user");

      // Add business role
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({ user_id: authData.user.id, role: "business" });

      if (roleError) throw roleError;

      // Create business record
      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .insert({
          owner_user_id: authData.user.id,
          name: businessName,
          address,
          city,
          postcode,
          latitude: latitude ? parseFloat(latitude) : null,
          longitude: longitude ? parseFloat(longitude) : null,
        })
        .select()
        .single();

      if (businessError) throw businessError;

      // If created from a lead, link them
      if (leadId && businessData) {
        try {
          await linkLeadToBusiness(leadId, businessData.id);
          toast({ title: "Business created and linked to lead!" });
          navigate(`/admin/outreach/${leadId}`);
          return;
        } catch (linkError) {
          console.error("Failed to link lead:", linkError);
          // Still show success but warn about linking
          toast({ 
            title: "Business created", 
            description: "But failed to link to lead. You can link manually.",
            variant: "default"
          });
        }
      } else {
        toast({ title: "Business created successfully!" });
      }

      navigate("/admin/businesses");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to create business",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {leadId && (
          <Button variant="ghost" size="sm" asChild className="mb-4">
            <Link to={`/admin/outreach/${leadId}`}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Lead
            </Link>
          </Button>
        )}

        <AdminPageHeader 
          title="Add New Business" 
          subtitle={leadId ? "Creating business from lead" : "Create a new business account"} 
        />

        {leadId && (
          <Alert className="mb-4">
            <Info className="h-4 w-4" />
            <AlertDescription>
              This business will be automatically linked to the lead after creation.
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Add New Business</CardTitle>
            {prefilledName && (
              <CardDescription>Pre-filled from lead: {prefilledName}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Owner Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="owner@business.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Temporary Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="businessName">Business Name</Label>
                <Input
                  id="businessName"
                  placeholder="Business Name"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  placeholder="123 Main St"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="postcode">Postcode</Label>
                  <Input
                    id="postcode"
                    placeholder="12345"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-base font-semibold">Location (for map & distance)</Label>
                <p className="text-sm text-muted-foreground">Used to show deals to students near this shop</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="latitude">Latitude</Label>
                    <Input
                      id="latitude"
                      type="number"
                      step="any"
                      placeholder="51.5074"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="longitude">Longitude</Label>
                    <Input
                      id="longitude"
                      type="number"
                      step="any"
                      placeholder="-0.1278"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                    />
                  </div>
                </div>
                {(latitude && !longitude) || (!latitude && longitude) ? (
                  <p className="text-sm text-amber-600">Both latitude and longitude should be filled in together</p>
                ) : null}
              </div>

              {notes && (
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (from lead)</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional notes..."
                    rows={2}
                  />
                  <p className="text-xs text-muted-foreground">
                    These notes are for your reference only and won't be saved to the business record.
                  </p>
                </div>
              )}

              <div className="flex gap-3">
                <Button type="submit" disabled={loading}>
                  {loading ? "Creating..." : "Create Business"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => navigate(leadId ? `/admin/outreach/${leadId}` : "/admin/businesses")}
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
