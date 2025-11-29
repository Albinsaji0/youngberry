import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getUserRole, getRoleRedirectPath } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw new Error(error.message || "Invalid email or password");
      }

      if (data.user) {
        let role = await getUserRole(data.user.id);
        
        // If no role exists, create a default student role (handles "ghost users")
        if (!role) {
          console.log("No role found for user, creating default student role");
          const { error: roleError } = await supabase
            .from("user_roles")
            .insert({ user_id: data.user.id, role: "student" });

          if (roleError) {
            console.error("Failed to create default role:", roleError);
            throw new Error("Account setup incomplete. Please contact support.");
          }
          
          role = "student";
        }

        // Track login event
        import("@/lib/eventTracking").then(({ trackEvent }) => {
          trackEvent({
            eventType: "user_login",
            entityType: "user",
            entityId: data.user.id,
            metadata: { role }
          });
        });
        
        navigate(getRoleRedirectPath(role));
        
        toast({
          title: "Welcome back!",
          description: `Logged in as ${role}`
        });
      }
    } catch (error: any) {
      console.error("Login error:", error);
      toast({
        variant: "destructive",
        title: "Login failed",
        description: error.message || "Invalid email or password",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold text-primary">Youngberry</CardTitle>
          <CardDescription>Sign in to your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Log in"}
            </Button>
          </form>
            <div className="mt-4 text-center text-sm space-y-1">
            <Link to="/signup/student" className="text-primary hover:underline">
              Student sign up
            </Link>
            <span className="mx-2 text-muted-foreground">•</span>
            <Link to="/forgot-password" className="text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          
          <div className="mt-4 pt-4 border-t border-border text-center">
            <p className="text-sm text-muted-foreground mb-2">Not a student?</p>
            <Link to="/signup/customer">
              <Button variant="outline" size="sm" className="w-full">
                Continue as customer
              </Button>
            </Link>
          </div>
          
          {/* TESTING ONLY: Remove before production */}
          <div className="mt-6 pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground text-center mb-2">Admin testing</p>
            <Link to="/signup/admin">
              <Button variant="outline" size="sm" className="w-full text-xs">
                Create admin account (testing only)
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
