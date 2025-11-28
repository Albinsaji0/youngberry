import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { MessageSquare, User, Briefcase } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type SupportRequest = {
  id: string;
  subject: string;
  message: string;
  status: string;
  role: string | null;
  student_user_id: string | null;
  business_id: string | null;
  admin_response: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  student_email?: string;
  business_name?: string;
};

export default function AdminSupportRequests() {
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<SupportRequest[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedRequest, setSelectedRequest] = useState<SupportRequest | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [adminResponse, setAdminResponse] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadRequests();
  }, []);

  useEffect(() => {
    filterRequests();
  }, [requests, roleFilter, statusFilter]);

  const loadRequests = async () => {
    try {
      const { data, error } = await supabase
        .from("support_request")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Enrich with student/business info
      const enrichedData = await Promise.all(
        (data || []).map(async (request) => {
          let studentEmail = undefined;
          let businessName = undefined;

          if (request.student_user_id) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("email")
              .eq("user_id", request.student_user_id)
              .maybeSingle();
            studentEmail = profile?.email;
          }

          if (request.business_id) {
            const { data: business } = await supabase
              .from("business")
              .select("name")
              .eq("id", request.business_id)
              .maybeSingle();
            businessName = business?.name;
          }

          return {
            ...request,
            student_email: studentEmail,
            business_name: businessName
          };
        })
      );

      setRequests(enrichedData);
    } catch (error) {
      console.error("Error loading support requests:", error);
      toast({
        title: "Error loading support requests",
        variant: "destructive"
      });
    }
  };

  const filterRequests = () => {
    let filtered = [...requests];

    if (roleFilter !== "all") {
      filtered = filtered.filter(r => r.role === roleFilter);
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(r => r.status === statusFilter);
    }

    setFilteredRequests(filtered);
  };

  const handleUpdateStatus = async (requestId: string, newStatus: string) => {
    setUpdatingStatus(true);
    try {
      const updateData: any = { status: newStatus };
      
      if (newStatus === "resolved") {
        updateData.resolved_at = new Date().toISOString();
      }

      if (adminResponse && selectedRequest?.id === requestId) {
        updateData.admin_response = adminResponse;
      }

      const { error } = await supabase
        .from("support_request")
        .update(updateData)
        .eq("id", requestId);

      if (error) throw error;

      // Log audit
      await supabase.from("audit_log").insert({
        admin_user_id: (await supabase.auth.getUser()).data.user?.id,
        action_type: "update_support_request",
        entity_type: "support_request",
        entity_id: requestId,
        metadata: { status: newStatus }
      });

      toast({
        title: "Status updated",
        description: `Support request marked as ${newStatus}`
      });

      setAdminResponse("");
      loadRequests();
      if (selectedRequest?.id === requestId) {
        setDetailDialogOpen(false);
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error updating status",
        variant: "destructive"
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open": return "destructive";
      case "in_progress": return "default";
      case "resolved": return "secondary";
      default: return "default";
    }
  };

  const getRoleIcon = (role: string | null) => {
    if (role === "student") return <User className="h-4 w-4" />;
    if (role === "business") return <Briefcase className="h-4 w-4" />;
    return <MessageSquare className="h-4 w-4" />;
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <AdminPageHeader title="Support Requests" subtitle="Manage student and business support tickets" />

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="student">Students</SelectItem>
                  <SelectItem value="business">Businesses</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Requests ({filteredRequests.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredRequests.map((request) => (
                <div key={request.id} className="p-4 border rounded-lg space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={getStatusColor(request.status)}>
                          {request.status}
                        </Badge>
                        {request.role && (
                          <Badge variant="outline" className="flex items-center gap-1">
                            {getRoleIcon(request.role)}
                            {request.role}
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-semibold">{request.subject}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {request.message}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        From: {request.student_email || request.business_name || "Unknown"} • 
                        {format(new Date(request.created_at), " MMM dd, yyyy")}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setAdminResponse(request.admin_response || "");
                          setDetailDialogOpen(true);
                        }}
                      >
                        View Details
                      </Button>
                      <Select
                        value={request.status}
                        onValueChange={(value) => handleUpdateStatus(request.id, value)}
                        disabled={updatingStatus}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Detail Dialog */}
        <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Support Request Details</DialogTitle>
            </DialogHeader>
            {selectedRequest && (
              <div className="space-y-4">
                <div>
                  <Label>From</Label>
                  <p className="text-sm">{selectedRequest.student_email || selectedRequest.business_name || "Unknown"}</p>
                  <p className="text-xs text-muted-foreground">
                    Role: {selectedRequest.role || "N/A"}
                  </p>
                </div>
                <div>
                  <Label>Subject</Label>
                  <p className="text-sm font-semibold">{selectedRequest.subject}</p>
                </div>
                <div>
                  <Label>Message</Label>
                  <div className="bg-muted/50 rounded p-3">
                    <p className="text-sm whitespace-pre-wrap">{selectedRequest.message}</p>
                  </div>
                </div>
                <div>
                  <Label htmlFor="response">Admin Response</Label>
                  <Textarea
                    id="response"
                    placeholder="Add a response or internal note..."
                    value={adminResponse}
                    onChange={(e) => setAdminResponse(e.target.value)}
                    rows={4}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleUpdateStatus(selectedRequest.id, "in_progress")}
                    disabled={updatingStatus}
                    variant="outline"
                    className="flex-1"
                  >
                    Mark In Progress
                  </Button>
                  <Button
                    onClick={() => handleUpdateStatus(selectedRequest.id, "resolved")}
                    disabled={updatingStatus}
                    className="flex-1"
                  >
                    Mark Resolved
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
