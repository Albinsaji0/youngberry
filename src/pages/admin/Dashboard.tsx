import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, 
  Briefcase, 
  ShoppingBag, 
  Heart, 
  FileText, 
  Shield,
  Target,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  TrendingUp
} from "lucide-react";

type Stats = {
  students: number;
  businesses: number;
  admins: number;
  activeDeals: number;
  totalPosts: number;
  totalReactions: number;
};

type OutreachStats = {
  toContact: number;
  approached: number;
  accepted: number;
  overdueFollowUps: number;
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
  const [outreachStats, setOutreachStats] = useState<OutreachStats>({
    toContact: 0,
    approached: 0,
    accepted: 0,
    overdueFollowUps: 0
  });
  const [loadingOutreach, setLoadingOutreach] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadStats();
    loadOutreachStats();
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

  const loadOutreachStats = async () => {
    try {
      // Fetch all leads with stage and follow-up info
      const { data: leads, error } = await supabase
        .from("merchant_lead")
        .select("stage, next_follow_up_at");

      if (error) {
        console.error("Failed to load outreach stats:", error);
        return;
      }

      const now = new Date();

      // Count by stage
      const toContact = leads?.filter(l => l.stage === "to_contact").length || 0;
      const approached = leads?.filter(l => l.stage === "approached").length || 0;
      const accepted = leads?.filter(l => l.stage === "accepted").length || 0;

      // Count overdue follow-ups (next_follow_up_at < now AND stage in approached/accepted)
      const overdueFollowUps = leads?.filter(l => {
        if (!l.next_follow_up_at) return false;
        if (!["approached", "accepted"].includes(l.stage)) return false;
        return new Date(l.next_follow_up_at) < now;
      }).length || 0;

      setOutreachStats({
        toContact,
        approached,
        accepted,
        overdueFollowUps
      });
    } catch (error) {
      console.error("Failed to load outreach stats:", error);
    } finally {
      setLoadingOutreach(false);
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

  const totalPipeline = outreachStats.toContact + outreachStats.approached + outreachStats.accepted;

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

        {/* Outreach Stats Card */}
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Merchant Outreach
              </CardTitle>
              <CardDescription>
                {totalPipeline} leads in pipeline
              </CardDescription>
            </div>
            <Button size="sm" asChild>
              <Link to="/admin/outreach">
                View All
                <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* To Contact */}
              <div className="p-4 rounded-lg bg-background border">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="h-4 w-4 text-blue-500" />
                  <span className="text-sm font-medium">To Contact</span>
                </div>
                <div className="text-2xl font-bold">
                  {loadingOutreach ? "—" : outreachStats.toContact}
                </div>
                <Button 
                  variant="link" 
                  size="sm" 
                  className="p-0 h-auto text-xs" 
                  asChild
                >
                  <Link to="/admin/outreach">View list</Link>
                </Button>
              </div>

              {/* Approached */}
              <div className="p-4 rounded-lg bg-background border">
                <div className="flex items-center gap-2 mb-1">
                  <UserCheck className="h-4 w-4 text-amber-500" />
                  <span className="text-sm font-medium">Approached</span>
                </div>
                <div className="text-2xl font-bold">
                  {loadingOutreach ? "—" : outreachStats.approached}
                </div>
                <Button 
                  variant="link" 
                  size="sm" 
                  className="p-0 h-auto text-xs" 
                  asChild
                >
                  <Link to="/admin/outreach?stage=approached">View list</Link>
                </Button>
              </div>

              {/* Accepted */}
              <div className="p-4 rounded-lg bg-background border">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span className="text-sm font-medium">Accepted</span>
                </div>
                <div className="text-2xl font-bold">
                  {loadingOutreach ? "—" : outreachStats.accepted}
                </div>
                <Button 
                  variant="link" 
                  size="sm" 
                  className="p-0 h-auto text-xs" 
                  asChild
                >
                  <Link to="/admin/outreach?stage=accepted">View list</Link>
                </Button>
              </div>

              {/* Overdue Follow-ups */}
              <div className={`p-4 rounded-lg border ${outreachStats.overdueFollowUps > 0 ? 'bg-destructive/10 border-destructive/30' : 'bg-background'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <AlertCircle className={`h-4 w-4 ${outreachStats.overdueFollowUps > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
                  <span className="text-sm font-medium">Overdue</span>
                  {outreachStats.overdueFollowUps > 0 && (
                    <Badge variant="destructive" className="text-xs px-1.5 py-0">!</Badge>
                  )}
                </div>
                <div className={`text-2xl font-bold ${outreachStats.overdueFollowUps > 0 ? 'text-destructive' : ''}`}>
                  {loadingOutreach ? "—" : outreachStats.overdueFollowUps}
                </div>
                <Button 
                  variant="link" 
                  size="sm" 
                  className={`p-0 h-auto text-xs ${outreachStats.overdueFollowUps > 0 ? 'text-destructive' : ''}`}
                  asChild
                >
                  <Link to="/admin/outreach?overdue=true">View overdue</Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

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
              <CardTitle>Growth</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild className="w-full">
                <Link to="/admin/outreach">Merchant Outreach</Link>
              </Button>
              {outreachStats.overdueFollowUps > 0 && (
                <Button asChild variant="destructive" className="w-full">
                  <Link to="/admin/outreach?overdue=true">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    {outreachStats.overdueFollowUps} Overdue Follow-ups
                  </Link>
                </Button>
              )}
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

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>System Tools</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Button asChild variant="outline">
                <Link to="/admin/announcements">Announcements</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/admin/support">Support Requests</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/admin/deletion-requests">Deletion Requests</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/admin/audit-log">Audit Log</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
