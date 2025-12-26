import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Check, X, Loader2, UserPlus, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

interface FriendRequest {
  id: string;
  sender_user_id: string;
  receiver_user_id: string;
  status: "pending" | "accepted" | "declined" | "cancelled";
  created_at: string;
  sender_profile?: {
    username: string | null;
    avatar_url: string | null;
  };
  receiver_profile?: {
    username: string | null;
    avatar_url: string | null;
  };
}

interface FriendRequestsListProps {
  onRequestHandled?: () => void;
}

export function FriendRequestsList({ onRequestHandled }: FriendRequestsListProps) {
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const fetchRequests = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      setCurrentUserId(user.id);

      const { data, error } = await supabase
        .from("friend_request")
        .select("*")
        .or(`sender_user_id.eq.${user.id},receiver_user_id.eq.${user.id}`)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch profiles for each request
      const requestsWithProfiles = await Promise.all(
        (data || []).map(async (request) => {
          const [senderProfile, receiverProfile] = await Promise.all([
            supabase
              .from("profiles")
              .select("username, avatar_url")
              .eq("user_id", request.sender_user_id)
              .maybeSingle(),
            supabase
              .from("profiles")
              .select("username, avatar_url")
              .eq("user_id", request.receiver_user_id)
              .maybeSingle(),
          ]);

          return {
            ...request,
            sender_profile: senderProfile.data,
            receiver_profile: receiverProfile.data,
          };
        })
      );

      setRequests(requestsWithProfiles);
    } catch (err) {
      console.error("Error fetching requests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAccept = async (requestId: string) => {
    setProcessingId(requestId);
    try {
      const { error } = await supabase.rpc("accept_friend_request", {
        request_id: requestId,
      });

      if (error) throw error;

      toast.success("Friend request accepted!");
      fetchRequests();
      onRequestHandled?.();
    } catch (err) {
      console.error("Error accepting request:", err);
      toast.error("Failed to accept request");
    } finally {
      setProcessingId(null);
    }
  };

  const handleDecline = async (requestId: string) => {
    setProcessingId(requestId);
    try {
      const { error } = await supabase
        .from("friend_request")
        .update({ status: "declined" })
        .eq("id", requestId);

      if (error) throw error;

      toast.success("Friend request declined");
      fetchRequests();
      onRequestHandled?.();
    } catch (err) {
      console.error("Error declining request:", err);
      toast.error("Failed to decline request");
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancel = async (requestId: string) => {
    setProcessingId(requestId);
    try {
      const { error } = await supabase
        .from("friend_request")
        .delete()
        .eq("id", requestId);

      if (error) throw error;

      toast.success("Request cancelled");
      fetchRequests();
      onRequestHandled?.();
    } catch (err) {
      console.error("Error cancelling request:", err);
      toast.error("Failed to cancel request");
    } finally {
      setProcessingId(null);
    }
  };

  const incomingRequests = requests.filter(
    (r) => r.receiver_user_id === currentUserId
  );
  const outgoingRequests = requests.filter(
    (r) => r.sender_user_id === currentUserId
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (requests.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {incomingRequests.length > 0 && (
        <Card className="bg-card/50 border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Friend Requests
              <Badge variant="secondary">{incomingRequests.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {incomingRequests.map((request) => (
              <div
                key={request.id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={request.sender_profile?.avatar_url || undefined} />
                    <AvatarFallback>
                      {request.sender_profile?.username?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">
                      @{request.sender_profile?.username || "Unknown"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(request.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDecline(request.id)}
                    disabled={processingId === request.id}
                  >
                    {processingId === request.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <X className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleAccept(request.id)}
                    disabled={processingId === request.id}
                  >
                    {processingId === request.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {outgoingRequests.length > 0 && (
        <Card className="bg-card/50 border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Sent Requests
              <Badge variant="outline">{outgoingRequests.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {outgoingRequests.map((request) => (
              <div
                key={request.id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={request.receiver_profile?.avatar_url || undefined} />
                    <AvatarFallback>
                      {request.receiver_profile?.username?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">
                      @{request.receiver_profile?.username || "Unknown"}
                    </p>
                    <p className="text-xs text-muted-foreground">Pending</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCancel(request.id)}
                  disabled={processingId === request.id}
                >
                  {processingId === request.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Cancel"
                  )}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
