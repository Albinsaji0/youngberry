import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { format } from "date-fns";

interface SupportRequest {
  id: string;
  subject: string;
  message: string;
  status: string;
  admin_response: string | null;
  created_at: string;
  resolved_at: string | null;
}

interface SupportRequestsListProps {
  businessId: string;
}

export function SupportRequestsList({ businessId }: SupportRequestsListProps) {
  const { toast } = useToast();
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, [businessId]);

  const fetchRequests = async () => {
    try {
      const { data, error } = await supabase
        .from("support_request")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error("Error fetching support requests:", error);
      toast({
        title: "Error",
        description: "Couldn't load your support requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return { variant: "default" as const, icon: MessageSquare, label: "Open" };
      case "in_progress":
        return { variant: "secondary" as const, icon: Clock, label: "In Progress" };
      case "resolved":
        return { variant: "outline" as const, icon: CheckCircle, label: "Resolved" };
      default:
        return { variant: "secondary" as const, icon: AlertCircle, label: status };
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Loading requests...
        </CardContent>
      </Card>
    );
  }

  if (requests.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Support Requests</CardTitle>
          <CardDescription>View and track your support conversations</CardDescription>
        </CardHeader>
        <CardContent className="py-8 text-center text-muted-foreground">
          <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p>No support requests yet</p>
          <p className="text-sm mt-1">Use the form above to contact Youngberry support</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Support Requests</CardTitle>
        <CardDescription>View and track your support conversations</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {requests.map((request) => {
          const statusInfo = getStatusBadge(request.status);
          const Icon = statusInfo.icon;

          return (
            <div key={request.id} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold mb-1">{request.subject}</h4>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {request.message}
                  </p>
                </div>
                <Badge variant={statusInfo.variant} className="flex-shrink-0">
                  <Icon className="h-3 w-3 mr-1" />
                  {statusInfo.label}
                </Badge>
              </div>

              {request.admin_response && (
                <div className="bg-muted p-3 rounded-md">
                  <p className="text-sm font-medium mb-1">Response from Youngberry:</p>
                  <p className="text-sm">{request.admin_response}</p>
                </div>
              )}

              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span>Created {format(new Date(request.created_at), "MMM d, yyyy")}</span>
                {request.resolved_at && (
                  <span>• Resolved {format(new Date(request.resolved_at), "MMM d, yyyy")}</span>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
