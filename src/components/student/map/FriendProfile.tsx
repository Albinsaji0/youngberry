import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  ArrowLeft, 
  UserMinus, 
  EyeOff,
  Loader2,
  Clock
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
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
  last_active_at?: string | null;
}

interface FriendProfileProps {
  friend: Friend;
  onBack: () => void;
  onRemoved: () => void;
}

export function FriendProfile({ friend, onBack, onRemoved }: FriendProfileProps) {
  const [removing, setRemoving] = useState(false);

  const handleRemoveFriend = async () => {
    setRemoving(true);
    try {
      const { error } = await supabase
        .from("friendship")
        .delete()
        .eq("id", friend.friendship_id);

      if (error) throw error;

      toast.success("Friend removed");
      onRemoved();
    } catch (err) {
      console.error("Error removing friend:", err);
      toast.error("Failed to remove friend");
    } finally {
      setRemoving(false);
    }
  };

  const getActiveText = (lastActiveAt: string | null) => {
    if (!lastActiveAt) return "Last seen: Unknown";
    const lastActive = new Date(lastActiveAt);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - lastActive.getTime()) / (1000 * 60));
    
    if (diffMinutes < 5) return "Active now";
    return `Last active ${formatDistanceToNow(lastActive, { addSuffix: true })}`;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="font-semibold text-lg">Friend Profile</h2>
      </div>

      {/* Profile Content */}
      <div className="flex-1 flex flex-col items-center">
        <Avatar className="h-24 w-24 mb-4">
          <AvatarImage src={friend.avatar_url || undefined} />
          <AvatarFallback className="bg-primary/10 text-primary text-2xl">
            {friend.username?.charAt(0).toUpperCase() || "?"}
          </AvatarFallback>
        </Avatar>

        <h3 className="text-xl font-semibold text-foreground mb-1">
          @{friend.username || "Unknown"}
        </h3>

        <div className="flex items-center gap-2 text-muted-foreground mb-8">
          <Clock className="h-4 w-4" />
          <span className="text-sm">{getActiveText(friend.last_active_at || null)}</span>
        </div>

        {/* Actions */}
        <div className="w-full max-w-sm space-y-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start text-destructive hover:text-destructive"
                disabled={removing}
              >
                {removing ? (
                  <Loader2 className="h-4 w-4 mr-3 animate-spin" />
                ) : (
                  <UserMinus className="h-4 w-4 mr-3" />
                )}
                Remove friend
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
                <AlertDialogAction onClick={handleRemoveFriend}>
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
