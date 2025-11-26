import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, MapPin, Sparkles, QrCode, Ticket, Copy, Check } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Deal {
  id: string;
  title: string;
  description: string;
  category: string;
  image_url: string | null;
  image_alt: string | null;
  is_boosted: boolean;
  boost_expires_at: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  start_date: string | null;
  end_date: string | null;
  days_of_week: number[] | null;
  start_time: string | null;
  end_time: string | null;
  business: {
    id: string;
    name: string;
    address: string | null;
    city: string | null;
    postcode: string | null;
    postcode_area: string | null;
  };
}

export default function DealDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanDialogOpen, setScanDialogOpen] = useState(false);
  const [codeDialogOpen, setCodeDialogOpen] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);
  const [hasRedeemed, setHasRedeemed] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);

  useEffect(() => {
    fetchDeal();
  }, [id]);

  const fetchDeal = async () => {
    try {
      const { data, error } = await supabase
        .from("deal")
        .select(`
          *,
          business:business_id (
            id,
            name,
            address,
            city,
            postcode,
            postcode_area
          )
        `)
        .eq("id", id)
        .eq("status", "active")
        .maybeSingle();

      if (error) throw error;
      
      if (!data) {
        setDeal(null);
        toast({
          title: "Deal not available",
          description: "This deal is no longer active or has been removed.",
          variant: "destructive",
        });
      } else {
        setDeal(data);
        
        // Track view (increment view_count)
        await supabase
          .from("deal")
          .update({ view_count: (data.view_count || 0) + 1 })
          .eq("id", id);
      }
    } catch (error) {
      console.error("Error fetching deal:", error);
      toast({
        title: "Error",
        description: "Couldn't load deal details. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCode = () => {
    // Generate a random test code
    const code = `YB-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    setGeneratedCode(code);
    setCodeDialogOpen(true);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedCode);
    setCodeCopied(true);
    toast({
      title: "Code copied",
      description: "Code has been copied to clipboard",
    });
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const handleTestRedemption = async () => {
    if (isRedeeming || hasRedeemed) return;

    setIsRedeeming(true);
    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user) {
        toast({
          title: "Not signed in",
          description: "Please log in again to redeem this offer.",
          variant: "destructive",
        });
        return;
      }

      // Get business_id from deal
      const businessId = deal?.business?.id;
      if (!businessId) {
        toast({
          title: "Error",
          description: "Business information not available.",
          variant: "destructive",
        });
        return;
      }

      // Insert redemption
      const { error: redemptionError } = await supabase
        .from("redemption")
        .insert({
          deal_id: deal.id,
          business_id: businessId,
          student_user_id: user.id,
        });

      if (redemptionError) {
        console.error("Redemption error:", redemptionError);
        toast({
          title: "Could not redeem this offer",
          description: redemptionError.message || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      // Success
      setHasRedeemed(true);
      toast({
        title: "Offer redeemed",
        description: "This redemption has been logged for testing. You can now check your stats and merchant ROI.",
      });
    } catch (error) {
      console.error("Unexpected error during redemption:", error);
      toast({
        title: "Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsRedeeming(false);
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/student/home");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="animate-pulse">
          <div className="h-64 bg-muted"></div>
          <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
            <div className="h-8 bg-muted rounded w-3/4"></div>
            <div className="h-32 bg-muted rounded"></div>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <Button variant="ghost" onClick={handleBack} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">Deal No Longer Available</h2>
            <p className="text-muted-foreground">This deal has been paused or removed by the business.</p>
            <Button onClick={handleBack} className="mt-4">
              Browse Other Deals
            </Button>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  const isBoosted = deal.is_boosted && (!deal.boost_expires_at || new Date(deal.boost_expires_at) > new Date());

  const formatValidityPeriod = () => {
    const parts: string[] = [];
    
    if (deal.days_of_week && deal.days_of_week.length > 0) {
      const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      const days = deal.days_of_week.map(d => dayNames[d]).join(", ");
      parts.push(days);
    } else {
      parts.push("Every day");
    }

    if (deal.start_time && deal.end_time) {
      parts.push(`${deal.start_time.slice(0, 5)}–${deal.end_time.slice(0, 5)}`);
    } else {
      parts.push("All day");
    }

    if (deal.end_date) {
      parts.push(`until ${new Date(deal.end_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`);
    }

    return parts.join(" • ");
  };

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Hero Image */}
      <div className="relative h-64 overflow-hidden">
        {deal.image_url ? (
          <img
            src={deal.image_url}
            alt={deal.image_alt || deal.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.parentElement!.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5"></div>';
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5" />
        )}
        
        {/* Back Button Overlay */}
        <Button
          variant="secondary"
          size="sm"
          onClick={handleBack}
          className="absolute top-4 left-4 rounded-full shadow-lg"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        {isBoosted && (
          <Badge className="absolute top-4 right-4 bg-primary shadow-lg">
            <Sparkles className="h-3 w-3 mr-1" />
            Boosted
          </Badge>
        )}
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Business Info */}
        <div>
          <h1 className="text-3xl font-bold mb-2">{deal.business.name}</h1>
          <div className="flex items-start gap-2 text-muted-foreground mb-3">
            <MapPin className="h-4 w-4 mt-1 flex-shrink-0" />
            <div className="text-sm">
              {deal.business.address && <div>{deal.business.address}</div>}
              {deal.business.city && deal.business.postcode && (
                <div>{deal.business.city}, {deal.business.postcode}</div>
              )}
            </div>
          </div>
          <Badge variant="secondary" className="mb-2">{deal.category}</Badge>
        </div>

        {/* Best Offer Card */}
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-primary" />
              Best offer for you
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Select this offer and then scan to redeem
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              {(deal.discount_percent || deal.discount_amount) && (
                <Badge variant="secondary" className="mb-3 bg-primary/10 text-primary border-primary/20 text-lg px-3 py-1">
                  {deal.discount_amount 
                    ? `£${deal.discount_amount} OFF` 
                    : `${deal.discount_percent}% OFF`}
                </Badge>
              )}
              <h2 className="text-2xl font-bold mb-2">{deal.title}</h2>
              <p className="text-muted-foreground">{deal.description}</p>
            </div>
            <div className="pt-2 border-t">
              <p className="text-sm font-medium mb-1">Valid:</p>
              <p className="text-sm text-muted-foreground">{formatValidityPeriod()}</p>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            variant="outline"
            onClick={handleGenerateCode}
            className="w-full"
          >
            Generate code instead
          </Button>
          
          {/* Test Redemption Button */}
          <Button
            variant="secondary"
            onClick={handleTestRedemption}
            disabled={hasRedeemed || isRedeeming}
            className="w-full"
          >
            {hasRedeemed ? "Redeemed (testing)" : "Redeem this offer (testing)"}
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            For testing only – logs a redemption without scanning
          </p>
        </div>

        {/* Location Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Location
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm">
              <p className="font-semibold mb-1">{deal.business.name}</p>
              {deal.business.address && <p className="text-muted-foreground">{deal.business.address}</p>}
              {deal.business.city && deal.business.postcode && (
                <p className="text-muted-foreground">{deal.business.city}, {deal.business.postcode}</p>
              )}
            </div>

            {/* Map Placeholder */}
            <div className="h-48 bg-muted rounded-lg flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <MapPin className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Map preview coming soon</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Floating SCAN Button */}
      <div className="fixed bottom-20 left-0 right-0 px-4 pb-4">
        <div className="max-w-2xl mx-auto">
          <Button
            size="lg"
            onClick={() => setScanDialogOpen(true)}
            className="w-full h-14 rounded-full shadow-2xl text-lg font-semibold"
          >
            <QrCode className="h-5 w-5 mr-2" />
            SCAN
          </Button>
        </div>
      </div>

      {/* Scan Dialog */}
      <Dialog open={scanDialogOpen} onOpenChange={setScanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Scan QR Code</DialogTitle>
            <DialogDescription>
              QR code scanning coming soon. For now, show your student ID to redeem this deal.
            </DialogDescription>
          </DialogHeader>
          <div className="py-8 text-center">
            <QrCode className="h-24 w-24 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              This feature is being developed and will be available soon.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Generate Code Dialog */}
      <Dialog open={codeDialogOpen} onOpenChange={setCodeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your Code</DialogTitle>
            <DialogDescription>
              Show this code to staff or enter it on the merchant's website
            </DialogDescription>
          </DialogHeader>
          <div className="py-6 space-y-4">
            <div className="bg-muted rounded-lg p-6 text-center">
              <p className="text-3xl font-mono font-bold tracking-wider">{generatedCode}</p>
            </div>
            <Button
              variant="outline"
              onClick={handleCopyCode}
              className="w-full"
            >
              {codeCopied ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Code
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Note: This is a test code for development. Real codes will be implemented soon.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </div>
  );
}
