import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/student/BottomNav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState } from "react";
import { Bell, MapPin, FileText, HelpCircle, Shield, User, Trash2, LogOut } from "lucide-react";

interface Preferences {
  notify_new_deals: boolean;
  notify_favourite_deals: boolean;
  notify_updates: boolean;
  default_distance_km: number;
  use_location: boolean;
}

export default function StudentSettings() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [preferences, setPreferences] = useState<Preferences>({
    notify_new_deals: true,
    notify_favourite_deals: true,
    notify_updates: true,
    default_distance_km: 1,
    use_location: true,
  });
  const [loading, setLoading] = useState(true);
  const [supportDialogOpen, setSupportDialogOpen] = useState(false);
  const [supportSubject, setSupportSubject] = useState("");
  const [supportMessage, setSupportMessage] = useState("");
  const [deletionReason, setDeletionReason] = useState("");

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("student_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error && error.code !== "PGRST116") throw error;

      if (data) {
        setPreferences({
          notify_new_deals: data.notify_new_deals,
          notify_favourite_deals: data.notify_favourite_deals,
          notify_updates: data.notify_updates,
          default_distance_km: data.default_distance_km,
          use_location: data.use_location,
        });
      }
    } catch (error) {
      console.error("Error fetching preferences:", error);
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = async (updates: Partial<Preferences>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const newPreferences = { ...preferences, ...updates };
      setPreferences(newPreferences);

      const { error } = await supabase
        .from("student_preferences")
        .upsert({
          user_id: user.id,
          notify_new_deals: newPreferences.notify_new_deals,
          notify_favourite_deals: newPreferences.notify_favourite_deals,
          notify_updates: newPreferences.notify_updates,
          default_distance_km: newPreferences.default_distance_km,
          use_location: newPreferences.use_location,
        });

      if (error) throw error;
    } catch (error) {
      console.error("Error updating preferences:", error);
      toast({
        title: "Error",
        description: "Couldn't save your preferences",
        variant: "destructive",
      });
    }
  };

  const handleSubmitSupport = async () => {
    if (!supportSubject.trim() || !supportMessage.trim()) {
      toast({
        title: "Missing information",
        description: "Please fill in both subject and message",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from("support_request")
        .insert({
          student_user_id: user.id,
          role: "student",
          subject: supportSubject,
          message: supportMessage,
          status: "open",
        });

      if (error) throw error;

      toast({
        title: "Request sent",
        description: "We'll get back to you soon",
      });

      setSupportDialogOpen(false);
      setSupportSubject("");
      setSupportMessage("");
    } catch (error) {
      console.error("Error submitting support request:", error);
      toast({
        title: "Error",
        description: "Couldn't send your support request. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleRequestDeletion = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from("deletion_request")
        .insert({
          user_id: user.id,
          role: "student",
          reason: deletionReason || null,
          status: "pending"
        });

      if (error) throw error;

      // Track event
      import("@/lib/eventTracking").then(({ trackEvent }) => {
        trackEvent({
          eventType: "user_login",
          metadata: { action: "deletion_requested" }
        });
      });

      toast({
        title: "Deletion request submitted",
        description: "Your request has been recorded and will be processed soon."
      });

      setDeletionReason("");
    } catch (error) {
      console.error("Error submitting deletion request:", error);
      toast({
        title: "Error",
        description: "Couldn't submit your deletion request. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleLogout = async () => {
    try {
      // Track logout event
      import("@/lib/eventTracking").then(({ trackEvent }) => {
        trackEvent({
          eventType: "user_login",
          metadata: { action: "logout" }
        });
      });

      await supabase.auth.signOut();
      sessionStorage.clear();
      
      toast({
        title: "Logged out",
        description: "See you next time!"
      });

      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "Error",
        description: "Couldn't log out. Please try again.",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20 flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Settings</h1>
            <p className="text-sm text-muted-foreground">Manage your preferences</p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => navigate("/student/profile")}>
            <User className="h-5 w-5" />
          </Button>
        </div>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
            </CardTitle>
            <CardDescription>Choose what updates you want to receive</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="notify-new" className="cursor-pointer">
                New deals near me
              </Label>
              <Switch
                id="notify-new"
                checked={preferences.notify_new_deals}
                onCheckedChange={(checked) => updatePreference({ notify_new_deals: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="notify-fav" className="cursor-pointer">
                New deals from favourites
              </Label>
              <Switch
                id="notify-fav"
                checked={preferences.notify_favourite_deals}
                onCheckedChange={(checked) => updatePreference({ notify_favourite_deals: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="notify-updates" className="cursor-pointer">
                Youngberry updates
              </Label>
              <Switch
                id="notify-updates"
                checked={preferences.notify_updates}
                onCheckedChange={(checked) => updatePreference({ notify_updates: checked })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Location Preferences
            </CardTitle>
            <CardDescription>Set your default location settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="distance">Default distance</Label>
              <Select
                value={preferences.default_distance_km.toString()}
                onValueChange={(val) => updatePreference({ default_distance_km: parseFloat(val) })}
              >
                <SelectTrigger id="distance">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0.25">Within 250m</SelectItem>
                  <SelectItem value="0.5">Within 500m</SelectItem>
                  <SelectItem value="1">Within 1km</SelectItem>
                  <SelectItem value="3">Within 3km</SelectItem>
                  <SelectItem value="999">All distances</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between pt-2">
              <Label htmlFor="use-location" className="cursor-pointer">
                Use my current location
              </Label>
              <Switch
                id="use-location"
                checked={preferences.use_location}
                onCheckedChange={(checked) => updatePreference({ use_location: checked })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Legal */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Legal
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
          </CardContent>
        </Card>

        {/* Help & Support */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <HelpCircle className="h-5 w-5" />
              Help & Support
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/student/faq">
                <HelpCircle className="h-4 w-4 mr-2" />
                How Youngberry works
              </Link>
            </Button>

            <Dialog open={supportDialogOpen} onOpenChange={setSupportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <HelpCircle className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Contact Support</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject</Label>
                    <Input
                      id="subject"
                      value={supportSubject}
                      onChange={(e) => setSupportSubject(e.target.value)}
                      placeholder="What do you need help with?"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      value={supportMessage}
                      onChange={(e) => setSupportMessage(e.target.value)}
                      placeholder="Please describe your issue..."
                      rows={5}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setSupportDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSubmitSupport}>
                    Send Request
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>

        {/* Account Actions */}
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-lg text-destructive">Account Actions</CardTitle>
            <CardDescription>Manage your account and data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Log Out
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="w-full justify-start">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Request Account Deletion
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Request Account Deletion</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will submit a request to delete your account and all associated data. 
                    Our team will review and process your request within 30 days as per GDPR requirements.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="py-4">
                  <Label htmlFor="deletion-reason">Reason (optional)</Label>
                  <Textarea
                    id="deletion-reason"
                    placeholder="Tell us why you're leaving (helps us improve)..."
                    value={deletionReason}
                    onChange={(e) => setDeletionReason(e.target.value)}
                    rows={3}
                    className="mt-2"
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleRequestDeletion}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Submit Request
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
}
