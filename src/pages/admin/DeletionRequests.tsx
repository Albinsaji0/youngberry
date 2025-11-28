import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Trash2, User, Briefcase, CheckCircle } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type DeletionRequest = {
  id: string;
  user_id: string;
  role: string;
  reason: string | null;
  status: string;
  created_at: string;
  processed_at: string | null;
  processed_by: string | null;
  user_email?: string;
};

export default function AdminDeletionRequests() {
  const [requests, setRequests] = useState<DeletionRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<DeletionRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedRequest, setSelectedRequest] = useState<DeletionRequest | null>(null);
  const [showProcessDialog, setShowProcessDialog] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadRequests();
  }, []);

  useEffect(() => {
    filterRequests();
  }, [requests, statusFilter]);

  const loadRequests = async () => {
    try {
      const { data, error } = await supabase
        .from("deletion_request")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Enrich with user emails
      const enrichedData = await Promise.all(
        (data || []).map(async (request) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("email")
            .eq("user_id", request.user_id)
            .maybeSingle();

          return {
            ...request,
            user_email: profile?.email || "Unknown"
          };
        })
      );

      setRequests(enrichedData);
    } catch (error) {
      console.error("Error loading deletion requests:", error);
      toast({
        title: "Error loading requests",
        variant: "destructive"
      });
    }
  };

  const filterRequests = () => {
    if (statusFilter === "all") {
      setFilteredRequests(requests);
    } else {
      setFilteredRequests(requests.filter(r => r.status === statusFilter));
    }
  };

  const handleProcessRequest = async () => {
    if (!selectedRequest) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from("deletion_request")
        .update({
          status: "processed",
          processed_at: new Date().toISOString(),
          processed_by: user.id
        })
        .eq("id", selectedRequest.id);

      if (error) throw error;

      // Log audit
      await supabase.from("audit_log").insert({
        admin_user_id: user.id,
        action_type: "process_deletion_request",
        entity_type: "deletion_request",
        entity_id: selectedRequest.id,
        metadata: { user_email: selectedRequest.user_email, role: selectedRequest.role }
      });

      toast({
        title: "Request processed",
        description: "Deletion request marked as processed. Remember to manually delete user data according to GDPR requirements."
      });

      setShowProcessDialog(false);
      setSelectedRequest(null);
      loadRequests();
    } catch (error) {
      console.error("Error processing request:", error);
      toast({
        title: "Error processing request",
        variant: "destructive"
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "destructive";
      case "processed": return "secondary";
      default: return "default";
    }
  };

  const getRoleIcon = (role: string) => {
    if (role === "student") return <User className="h-4 w-4" />;
    if (role === "business") return <Briefcase className="h-4 w-4" />;
    return <User className="h-4 w-4" />;
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <AdminPageHeader 
          title="Account Deletion Requests" 
          subtitle="GDPR compliance - User account deletion requests" 
        />

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-64">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="processed">Processed</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deletion Requests ({filteredRequests.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredRequests.map((request) => (
                <div key={request.id} className="p-4 border rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={getStatusColor(request.status)}>
                          {request.status}
                        </Badge>
                        <Badge variant="outline" className="flex items-center gap-1">
                          {getRoleIcon(request.role)}
                          {request.role}
                        </Badge>
                      </div>
                      <p className="font-medium">{request.user_email}</p>
                      {request.reason && (
                        <p className="text-sm text-muted-foreground">
                          Reason: {request.reason}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Requested: {format(new Date(request.created_at), "MMM dd, yyyy 'at' HH:mm")}
                      </p>
                      {request.processed_at && (
                        <p className="text-xs text-muted-foreground">
                          Processed: {format(new Date(request.processed_at), "MMM dd, yyyy 'at' HH:mm")}
                        </p>
                      )}
                    </div>
                    {request.status === "pending" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setShowProcessDialog(true);
                        }}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Mark as Processed
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {filteredRequests.length === 0 && (
                <p className="text-center py-8 text-muted-foreground">
                  No deletion requests found
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <AlertDialog open={showProcessDialog} onOpenChange={setShowProcessDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Process Deletion Request</AlertDialogTitle>
              <AlertDialogDescription>
                This will mark the request as processed. You must manually:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Delete user account from auth.users (via Supabase dashboard)</li>
                  <li>Anonymize or delete associated data per GDPR</li>
                  <li>Confirm deletion via email to user</li>
                </ul>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleProcessRequest}>
                Mark as Processed
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
