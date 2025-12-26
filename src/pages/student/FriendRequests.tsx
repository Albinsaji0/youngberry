import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/student/BottomNav";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Check, X, Loader2, UserPlus, Inbox } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

interface FriendRequest {
  id: string;
  sender_user_id: string;
  created_at: string;
  sender_username: string | null;
  sender_avatar: string | null;
}

export default function FriendRequests() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchRequests = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get pending requests where current user is the receiver
      const { data, error } = await supabase
        .from("friend_request")
        .select("id, sender_user_id, created_at")
        .eq("receiver_user_id", user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch sender profiles
      const requestsWithProfiles = await Promise.all(
        (data || []).map(async (request) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("username, avatar_url")
            .eq("user_id", request.sender_user_id)
            .maybeSingle();

          return {
            ...request,
            sender_username: profile?.username || null,
            sender_avatar: profile?.avatar_url || null,
          };
        })
      );

      setRequests(requestsWithProfiles);
    } catch (err) {
      console.error("Error fetching requests:", err);
      toast.error("Failed to load friend requests");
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
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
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
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err) {
      console.error("Error declining request:", err);
      toast.error("Failed to decline request");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">Friend Requests</h1>
            <p className="text-sm text-muted-foreground">
              {requests.length} pending {requests.length === 1 ? "request" : "requests"}
            </p>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Empty State */}
        {!loading && requests.length === 0 && (
          <Card className="bg-card/50 border-border/50">
            <CardContent className="py-12 text-center">
              <Inbox className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-1">No pending requests</h3>
              <p className="text-sm text-muted-foreground mb-4">
                When someone sends you a friend request, it will appear here
              </p>
              <Button
                variant="outline"
                onClick={() => navigate("/student/friends")}
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Add Friends
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Requests List */}
        {!loading && requests.length > 0 && (
          <div className="space-y-3">
            {requests.map((request) => (
              <Card key={request.id} className="bg-card/50 border-border/50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={request.sender_avatar || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {request.sender_username?.charAt(0).toUpperCase() || "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">
                          @{request.sender_username || "Unknown"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(request.created_at), {
                            addSuffix: true,
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDecline(request.id)}
                        disabled={processingId === request.id}
                        className="text-destructive hover:text-destructive"
                      >
                        {processingId === request.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <X className="h-4 w-4 mr-1" />
                            Decline
                          </>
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
                          <>
                            <Check className="h-4 w-4 mr-1" />
                            Accept
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
