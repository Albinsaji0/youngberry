import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Users, Loader2, UserMinus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Friend {
  friendship_id: string;
  user_id: string;
  username: string | null;
  avatar_url: string | null;
}

export function FriendsList() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchFriends = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get all friendships
      const { data: friendships, error } = await supabase
        .from("friendship")
        .select("*")
        .or(`user_id_a.eq.${user.id},user_id_b.eq.${user.id}`);

      if (error) throw error;

      // Get friend user IDs
      const friendUserIds = (friendships || []).map((f) =>
        f.user_id_a === user.id ? f.user_id_b : f.user_id_a
      );

      if (friendUserIds.length === 0) {
        setFriends([]);
        setLoading(false);
        return;
      }

      // Fetch profiles
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("user_id, username, avatar_url")
        .in("user_id", friendUserIds);

      if (profilesError) throw profilesError;

      const friendsWithProfiles = (friendships || []).map((f) => {
        const friendUserId = f.user_id_a === user.id ? f.user_id_b : f.user_id_a;
        const profile = profiles?.find((p) => p.user_id === friendUserId);
        return {
          friendship_id: f.id,
          user_id: friendUserId,
          username: profile?.username || null,
          avatar_url: profile?.avatar_url || null,
        };
      });

      setFriends(friendsWithProfiles);
    } catch (err) {
      console.error("Error fetching friends:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFriends();
  }, []);

  const handleRemoveFriend = async (friendshipId: string) => {
    setRemovingId(friendshipId);
    try {
      const { error } = await supabase
        .from("friendship")
        .delete()
        .eq("id", friendshipId);

      if (error) throw error;

      toast.success("Friend removed");
      fetchFriends();
    } catch (err) {
      console.error("Error removing friend:", err);
      toast.error("Failed to remove friend");
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Users className="h-4 w-4" />
          Friends
          <Badge variant="secondary">{friends.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {friends.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No friends yet</p>
            <p className="text-xs">Add friends by scanning their QR code or using their friend code</p>
          </div>
        ) : (
          <div className="space-y-3">
            {friends.map((friend) => (
              <div
                key={friend.friendship_id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={friend.avatar_url || undefined} />
                    <AvatarFallback>
                      {friend.username?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium">
                    @{friend.username || "Unknown"}
                  </span>
                </div>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={removingId === friend.friendship_id}
                    >
                      {removingId === friend.friendship_id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserMinus className="h-4 w-4" />
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove friend?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to remove @{friend.username} from your friends?
                        You can always add them again later.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleRemoveFriend(friend.friendship_id)}
                      >
                        Remove
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
