import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, MapPin, Sparkles, CheckCircle, AlertTriangle, Flag } from "lucide-react";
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
  business: {
    name: string;
    address: string | null;
    city: string | null;
    postcode: string | null;
  };
}

export default function DealDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemed, setRedeemed] = useState(false);
  const [lastRedemption, setLastRedemption] = useState<Date | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    fetchDeal();
    checkRedemptionStatus();
  }, [id]);

  const fetchDeal = async () => {
    try {
      const { data, error } = await supabase
        .from("deal")
        .select(`
          *,
          business:business_id (
            name,
            address,
            city,
            postcode
          )
        `)
        .eq("id", id)
        .single();

      if (error) throw error;
      setDeal(data);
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

  const checkRedemptionStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("redemption")
        .select("redeemed_at")
        .eq("deal_id", id)
        .eq("student_user_id", user.id)
        .order("redeemed_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        const redemptionDate = new Date(data.redeemed_at);
        setLastRedemption(redemptionDate);
        
        // Check if redeemed in the last 24 hours
        const hoursSinceRedemption = (Date.now() - redemptionDate.getTime()) / (1000 * 60 * 60);
        if (hoursSinceRedemption < 24) {
          setRedeemed(true);
        }
      }
    } catch (error) {
      console.error("Error checking redemption status:", error);
    }
  };

  const handleRedeem = async () => {
    if (!deal) return;

    setRedeeming(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Error",
          description: "You must be logged in to redeem deals.",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase.from("redemption").insert({
        deal_id: deal.id,
        student_user_id: user.id,
        business_id: deal.business.name,
      });

      if (error) throw error;

      setRedeemed(true);
      setLastRedemption(new Date());
      toast({
        title: "Deal Redeemed!",
        description: "Show this screen to the staff to claim your discount.",
      });
    } catch (error) {
      console.error("Error redeeming deal:", error);
      toast({
        title: "Error",
        description: "Couldn't redeem deal. Please try again.",
        variant: "destructive",
      });
    } finally {
      setRedeeming(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!deal || !reportReason) {
      toast({
        title: "Error",
        description: "Please select a reason for reporting.",
        variant: "destructive",
      });
      return;
    }

    setSubmittingReport(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Error",
          description: "You must be logged in to report a deal.",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase.from("deal_report").insert({
        deal_id: deal.id,
        student_user_id: user.id,
        business_id: deal.business.name,
        reason: reportReason,
        details: reportDetails || null,
        status: "open",
      });

      if (error) {
        if (error.code === "23505") {
          toast({
            title: "Already Reported",
            description: "You've already reported this deal. Our team will review it soon.",
            variant: "destructive",
          });
          return;
        }
        throw error;
      }

      toast({
        title: "Report Submitted",
        description: "Thanks for letting us know. Our team will review this.",
      });

      setReportDialogOpen(false);
      setReportReason("");
      setReportDetails("");
    } catch (error) {
      console.error("Error submitting report:", error);
      toast({
        title: "Error",
        description: "Couldn't submit report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-3/4"></div>
            <div className="h-64 bg-muted rounded"></div>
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
          <Button variant="ghost" onClick={() => navigate("/student/home")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
          <div className="text-center py-12">
            <p className="text-muted-foreground">Deal not found.</p>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  const isBoosted = deal.is_boosted && (!deal.boost_expires_at || new Date(deal.boost_expires_at) > new Date());

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <Button variant="ghost" onClick={() => navigate("/student/home")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Home
        </Button>

        {/* Hero Section */}
        <Card className="mb-6 overflow-hidden">
          {deal.image_url && (
            <div className="relative aspect-video overflow-hidden">
              <img
                src={deal.image_url}
                alt={deal.image_alt || deal.title}
                className="w-full h-full object-cover"
              />
              {isBoosted && (
                <Badge className="absolute top-4 right-4 bg-primary">
                  <Sparkles className="h-3 w-3 mr-1" />
                  Boosted
                </Badge>
              )}
            </div>
          )}
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2">{deal.title}</CardTitle>
                <p className="text-lg text-muted-foreground mb-3">{deal.business.name}</p>
                <Badge variant="secondary">{deal.category}</Badge>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Offer Details */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>What's the offer?</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{deal.description}</p>
          </CardContent>
        </Card>

        {/* Location */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Where?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-semibold">{deal.business.name}</p>
            {deal.business.address && <p className="text-sm text-muted-foreground">{deal.business.address}</p>}
            {deal.business.city && deal.business.postcode && (
              <p className="text-sm text-muted-foreground">
                {deal.business.city}, {deal.business.postcode}
              </p>
            )}
          </CardContent>
        </Card>

        {/* How to Redeem */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>How to redeem</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                1. Tap the "Redeem now" button below
              </p>
              <p className="text-sm text-muted-foreground">
                2. Show the confirmation screen to staff at checkout
              </p>
              <p className="text-sm text-muted-foreground">
                3. Enjoy your discount!
              </p>
            </div>

            <Separator />

            {redeemed ? (
              <div className="bg-primary/10 border border-primary/20 rounded-lg p-6 text-center space-y-3">
                <CheckCircle className="h-12 w-12 text-primary mx-auto" />
                <div>
                  <h3 className="font-semibold text-lg mb-1">Deal Redeemed!</h3>
                  <p className="text-sm text-muted-foreground">
                    Redeemed {lastRedemption && new Date(lastRedemption).toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Show this screen to staff – enjoy your discount!
                  </p>
                </div>
              </div>
            ) : lastRedemption ? (
              <div className="space-y-3">
                <div className="bg-muted/50 rounded-lg p-4 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium mb-1">Recently redeemed</p>
                    <p className="text-muted-foreground">
                      You last redeemed this deal {new Date(lastRedemption).toLocaleString()}
                    </p>
                  </div>
                </div>
                <Button onClick={handleRedeem} disabled={redeeming} className="w-full" size="lg">
                  {redeeming ? "Redeeming..." : "Redeem Again"}
                </Button>
              </div>
            ) : (
              <Button onClick={handleRedeem} disabled={redeeming} className="w-full" size="lg">
                {redeeming ? "Redeeming..." : "Redeem Now"}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Report Problem */}
        <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full">
              <Flag className="h-4 w-4 mr-2" />
              Report a problem with this deal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Report a problem</DialogTitle>
              <DialogDescription>
                Let us know if something's wrong with this deal. We'll review it and take action if needed.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Reason</label>
                <Select value={reportReason} onValueChange={setReportReason}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Merchant refused to honour the deal">
                      Merchant refused to honour the deal
                    </SelectItem>
                    <SelectItem value="Deal details are incorrect">
                      Deal details are incorrect
                    </SelectItem>
                    <SelectItem value="Location is wrong">
                      Location is wrong
                    </SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Additional details (optional)</label>
                <Textarea
                  placeholder="Tell us more about the issue..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  rows={4}
                />
              </div>
              <Button onClick={handleSubmitReport} disabled={submittingReport || !reportReason} className="w-full">
                {submittingReport ? "Submitting..." : "Submit Report"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <BottomNav />
    </div>
  );
}
