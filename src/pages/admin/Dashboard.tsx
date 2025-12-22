import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Users, Briefcase, ShoppingBag, Eye, Heart, FileText, Shield } from "lucide-react";

type Stats = {
  students: number;
  businesses: number;
  admins: number;
  activeDeals: number;
  totalPosts: number;
  totalReactions: number;
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({ 
    students: 0, 
    businesses: 0, 
    admins: 0,
    activeDeals: 0,
    totalPosts: 0,
    totalReactions: 0
  });
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    const { data: roles } = await supabase.from("user_roles").select("role");

    const { data: deals } = await supabase
      .from("deal")
      .select("state");

    // Get total posts count
    const { count: postsCount } = await supabase
      .from("merchant_post")
      .select("*", { count: "exact", head: true });

    // Get total reactions count
    const { count: reactionsCount } = await supabase
      .from("post_reaction")
      .select("*", { count: "exact", head: true });

    if (roles) {
      const activeDealsCount = deals?.filter(d => d.state === "active").length || 0;

      setStats({
        students: roles.filter((r) => r.role === "student").length,
        businesses: roles.filter((r) => r.role === "business").length,
        admins: roles.filter((r) => r.role === "admin").length,
        activeDeals: activeDealsCount,
        totalPosts: postsCount || 0,
        totalReactions: reactionsCount || 0
      });
    }
  };

  const handleLogout = async () => {
    try {
      import("@/lib/eventTracking").then(({ trackEvent }) => {
        trackEvent({
          eventType: "user_login",
          metadata: { action: "logout" }
        });
      });

      await supabase.auth.signOut();
      sessionStorage.clear();
      
      toast({ 
        title: "Logged out successfully",
        description: "See you next time!"
      });
      
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "Logout failed",
        description: "Please try again",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Admin Control Tower</h1>
          <Button onClick={handleLogout} variant="outline">
            Logout
          </Button>
        </div>

        {/* User Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Students</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.students}</div>
              <p className="text-xs text-muted-foreground">
                Total registered students
              </p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Businesses</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.businesses}</div>
              <p className="text-xs text-muted-foreground">
                Active merchant accounts
              </p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Admins</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.admins}</div>
              <p className="text-xs text-muted-foreground">
                Platform administrators
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Engagement Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Deals</CardTitle>
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activeDeals}</div>
              <p className="text-xs text-muted-foreground">
                Currently live deals
              </p>
              <p className="text-xs text-muted-foreground mt-1 italic">
                Redeemed offline via student card
              </p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Posts</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalPosts.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                Merchant posts created
              </p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Reactions</CardTitle>
              <Heart className="h-4 w-4 text-pink-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalReactions.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                Student engagement on posts
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild className="w-full">
                <Link to="/admin/users">Manage Users</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/admin/businesses">Manage Businesses</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Content Moderation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild className="w-full">
                <Link to="/admin/deals">All Deals</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/admin/reports">Reports Queue</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Platform Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild variant="outline" className="w-full">
                <Link to="/admin/categories">Categories</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/admin/areas">Areas & Locations</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/admin/settings">Global Settings</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>System Tools</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild className="w-full">
                <Link to="/admin/announcements">Announcements</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/admin/support">Support Requests</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/admin/deletion-requests">Deletion Requests</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/admin/audit-log">Audit Log</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
