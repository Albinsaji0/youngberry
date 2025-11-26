import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { Search, Ban, CheckCircle, Shield, User, Briefcase } from "lucide-react";

type UserWithRole = {
  user_id: string;
  email: string;
  role: string;
  created_at: string;
  is_suspended: boolean;
  suspended_reason?: string;
};

export default function AdminUsers() {
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserWithRole[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserWithRole | null>(null);
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, roleFilter, statusFilter, searchQuery]);

  const loadUsers = async () => {
    const { data: rolesData, error: rolesError } = await supabase
      .from("user_roles")
      .select("user_id, role");

    if (rolesError) {
      toast({ title: "Error loading users", variant: "destructive" });
      return;
    }

    const { data: profilesData, error: profilesError } = await supabase
      .from("profiles")
      .select("user_id, email, created_at, is_suspended, suspended_reason");

    if (profilesError) {
      toast({ title: "Error loading profiles", variant: "destructive" });
      return;
    }

    const combined = profilesData.map(profile => {
      const userRole = rolesData.find(r => r.user_id === profile.user_id);
      return {
        user_id: profile.user_id,
        email: profile.email,
        role: userRole?.role || "unknown",
        created_at: profile.created_at,
        is_suspended: profile.is_suspended,
        suspended_reason: profile.suspended_reason || undefined
      };
    });

    setUsers(combined);
  };

  const filterUsers = () => {
    let filtered = [...users];

    if (roleFilter !== "all") {
      filtered = filtered.filter(u => u.role === roleFilter);
    }

    if (statusFilter !== "all") {
      const isSuspended = statusFilter === "suspended";
      filtered = filtered.filter(u => u.is_suspended === isSuspended);
    }

    if (searchQuery) {
      filtered = filtered.filter(u => 
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredUsers(filtered);
  };

  const handleSuspendToggle = async () => {
    if (!selectedUser) return;

    const newSuspendedState = !selectedUser.is_suspended;

    const { error } = await supabase
      .from("profiles")
      .update({
        is_suspended: newSuspendedState,
        suspended_at: newSuspendedState ? new Date().toISOString() : null,
        suspended_reason: newSuspendedState ? suspendReason : null
      })
      .eq("user_id", selectedUser.user_id);

    if (error) {
      toast({ title: "Error updating user", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: newSuspendedState ? "suspend_user" : "unsuspend_user",
      entity_type: "user",
      entity_id: selectedUser.user_id,
      metadata: { email: selectedUser.email, reason: suspendReason }
    });

    toast({ 
      title: newSuspendedState ? "User suspended" : "User unsuspended",
      description: `${selectedUser.email} has been ${newSuspendedState ? 'suspended' : 'unsuspended'}`
    });

    setShowSuspendDialog(false);
    setSelectedUser(null);
    setSuspendReason("");
    loadUsers();
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin": return <Shield className="h-4 w-4" />;
      case "business": return <Briefcase className="h-4 w-4" />;
      default: return <User className="h-4 w-4" />;
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin": return "destructive";
      case "business": return "default";
      default: return "secondary";
    }
  };

  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">User Management</h1>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="student">Students</SelectItem>
                  <SelectItem value="business">Businesses</SelectItem>
                  <SelectItem value="admin">Admins</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Users ({filteredUsers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredUsers.map((user) => (
                <div key={user.user_id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{user.email}</span>
                      <Badge variant={getRoleBadgeVariant(user.role)} className="flex items-center gap-1">
                        {getRoleIcon(user.role)}
                        {user.role}
                      </Badge>
                      {user.is_suspended && (
                        <Badge variant="destructive" className="flex items-center gap-1">
                          <Ban className="h-3 w-3" />
                          Suspended
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Created {format(new Date(user.created_at), "MMM dd, yyyy")}
                    </p>
                    {user.is_suspended && user.suspended_reason && (
                      <p className="text-sm text-destructive">Reason: {user.suspended_reason}</p>
                    )}
                  </div>
                  <Button
                    variant={user.is_suspended ? "default" : "destructive"}
                    size="sm"
                    onClick={() => {
                      setSelectedUser(user);
                      setShowSuspendDialog(true);
                    }}
                  >
                    {user.is_suspended ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Unsuspend
                      </>
                    ) : (
                      <>
                        <Ban className="h-4 w-4 mr-2" />
                        Suspend
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={showSuspendDialog} onOpenChange={setShowSuspendDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedUser?.is_suspended ? "Unsuspend User" : "Suspend User"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedUser?.is_suspended 
                ? `Are you sure you want to unsuspend ${selectedUser?.email}?`
                : `Are you sure you want to suspend ${selectedUser?.email}? They will be unable to log in.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!selectedUser?.is_suspended && (
            <div className="py-4">
              <Input
                placeholder="Reason for suspension..."
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
              />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSuspendToggle}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
