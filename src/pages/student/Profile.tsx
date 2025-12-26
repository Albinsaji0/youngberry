import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { User, Mail, Phone, GraduationCap, Settings, Lock, LogOut, CheckCircle, MapPin, Eye } from "lucide-react";

interface Profile {
  email: string;
  phone_number: string | null;
  university: string | null;
  show_on_map: boolean | null;
  share_location_with_friends: boolean | null;
}

export default function StudentProfile() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [university, setUniversity] = useState("");
  const [showOnMap, setShowOnMap] = useState(false);
  const [shareLocationWithFriends, setShareLocationWithFriends] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("email, phone_number, university, show_on_map, share_location_with_friends")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;

      setProfile(data);
      setPhoneNumber(data.phone_number || "");
      setUniversity(data.university || "");
      setShowOnMap(data.show_on_map || false);
      setShareLocationWithFriends(data.share_location_with_friends || false);
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast({
        title: "Error",
        description: "Couldn't load your profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from("profiles")
        .update({
          phone_number: phoneNumber || null,
          university: university || null,
        })
        .eq("user_id", user.id);

      if (error) throw error;

      toast({
        title: "Profile updated",
        description: "Your changes have been saved",
      });

      setEditMode(false);
      fetchProfile();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: "Couldn't update your profile",
        variant: "destructive",
      });
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure your passwords match",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Password too short",
        description: "Password must be at least 6 characters",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      toast({
        title: "Password changed",
        description: "Your password has been updated successfully",
      });

      setPasswordDialogOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error("Error changing password:", error);
      toast({
        title: "Error",
        description: error.message || "Couldn't change your password",
        variant: "destructive",
      });
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({ title: "Logged out successfully" });
    navigate("/login");
  };

  const getInitials = (email: string) => {
    return email.charAt(0).toUpperCase();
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
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Profile & Account</h1>
          <Button variant="ghost" size="icon" onClick={() => navigate("/student/settings")}>
            <Settings className="h-5 w-5" />
          </Button>
        </div>

        {/* Profile Header */}
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                  {profile && getInitials(profile.email)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h2 className="text-xl font-bold">
                  {profile?.email.split("@")[0] || "Student"}
                </h2>
                <p className="text-sm text-muted-foreground">{profile?.email}</p>
                <Badge variant="secondary" className="mt-2 gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Verified Student
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Account Information</CardTitle>
            {!editMode && (
              <Button variant="outline" size="sm" onClick={() => setEditMode(true)}>
                Edit
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email
              </Label>
              <Input id="email" value={profile?.email || ""} disabled />
              <p className="text-xs text-muted-foreground">Email cannot be changed</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Phone Number
              </Label>
              <Input
                id="phone"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                disabled={!editMode}
                placeholder="Optional"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="university" className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4" />
                University / Campus
              </Label>
              <Input
                id="university"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                disabled={!editMode}
                placeholder="Optional"
              />
            </div>

            {editMode && (
              <div className="flex gap-2 pt-2">
                <Button onClick={handleSaveProfile} className="flex-1">
                  Save Changes
                </Button>
                <Button variant="outline" onClick={() => {
                  setEditMode(false);
                  setPhoneNumber(profile?.phone_number || "");
                  setUniversity(profile?.university || "");
                }}>
                  Cancel
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Security */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full">
                  Change Password
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Change Password</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-password">New Password</Label>
                    <Input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm Password</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleChangePassword}>
                    Change Password
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button variant="destructive" className="w-full" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Log Out
            </Button>
          </CardContent>
        </Card>

        {/* Privacy */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Privacy
            </CardTitle>
            <CardDescription>
              Control how others can see you on the map
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="show-on-map" className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Show me on the map
                </Label>
                <p className="text-xs text-muted-foreground">
                  Allow your approximate location to appear on friends' maps
                </p>
              </div>
              <Switch
                id="show-on-map"
                checked={showOnMap}
                disabled={savingPrivacy}
                onCheckedChange={async (checked) => {
                  setShowOnMap(checked);
                  setSavingPrivacy(true);
                  try {
                    const { data: { user } } = await supabase.auth.getUser();
                    if (!user) return;
                    
                    const { error } = await supabase
                      .from("profiles")
                      .update({ show_on_map: checked })
                      .eq("user_id", user.id);
                    
                    if (error) throw error;
                    
                    toast({
                      title: checked ? "Visible on map" : "Hidden from map",
                      description: checked 
                        ? "Friends can now see your approximate location" 
                        : "You're now hidden from the map",
                    });
                  } catch (err) {
                    setShowOnMap(!checked);
                    toast({
                      title: "Error",
                      description: "Couldn't update privacy setting",
                      variant: "destructive",
                    });
                  } finally {
                    setSavingPrivacy(false);
                  }
                }}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="share-location" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Share location with friends
                </Label>
                <p className="text-xs text-muted-foreground">
                  Let friends see your general area when you're active
                </p>
              </div>
              <Switch
                id="share-location"
                checked={shareLocationWithFriends}
                disabled={savingPrivacy}
                onCheckedChange={async (checked) => {
                  setShareLocationWithFriends(checked);
                  setSavingPrivacy(true);
                  try {
                    const { data: { user } } = await supabase.auth.getUser();
                    if (!user) return;
                    
                    const { error } = await supabase
                      .from("profiles")
                      .update({ share_location_with_friends: checked })
                      .eq("user_id", user.id);
                    
                    if (error) throw error;
                    
                    toast({
                      title: checked ? "Location sharing on" : "Location sharing off",
                      description: checked 
                        ? "Friends can see your general area" 
                        : "Your location is now private",
                    });
                  } catch (err) {
                    setShareLocationWithFriends(!checked);
                    toast({
                      title: "Error",
                      description: "Couldn't update privacy setting",
                      variant: "destructive",
                    });
                  } finally {
                    setSavingPrivacy(false);
                  }
                }}
              />
            </div>

            <p className="text-xs text-muted-foreground pt-2 border-t">
              Your exact location is never shared. Only a general area is shown to protect your privacy.
            </p>
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
}
