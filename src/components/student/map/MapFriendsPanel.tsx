import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { 
  UserPlus, 
  Users, 
  QrCode, 
  Hash, 
  Search, 
  Loader2, 
  Check, 
  X,
  AtSign,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { FriendCodeInput } from "@/components/student/friends/FriendCodeInput";
import { QRCodeDisplay } from "@/components/student/friends/QRCodeDisplay";
import { UsernameSearch } from "@/components/student/friends/UsernameSearch";
import { FriendProfile } from "./FriendProfile";

interface Friend {
  friendship_id: string;
  user_id: string;
  username: string | null;
  avatar_url: string | null;
  last_active_at?: string | null;
}

interface FriendRequest {
  id: string;
  sender_user_id: string;
  receiver_user_id: string;
  status: string;
  created_at: string;
  sender_profile?: {
    username: string | null;
    avatar_url: string | null;
  };
}

interface MapFriendsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFriendSelect?: (friendUserId: string) => void;
}

export function MapFriendsPanel({ open, onOpenChange, onFriendSelect }: MapFriendsPanelProps) {
  const [activeTab, setActiveTab] = useState("friends");
  const [addMethod, setAddMethod] = useState<"code" | "search" | "qr" | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [myFriendCode, setMyFriendCode] = useState<string | null>(null);
  const [myUsername, setMyUsername] = useState<string | null>(null);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [sendingRequest, setSendingRequest] = useState(false);
  const [editingUsername, setEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [savingUsername, setSavingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      fetchData();
    }
  }, [open]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      setCurrentUserId(user.id);

      // Fetch current user's profile for friend code
      const { data: myProfile } = await supabase
        .from("profiles")
        .select("friend_code, username")
        .eq("user_id", user.id)
        .maybeSingle();
      
      setMyFriendCode(myProfile?.friend_code || null);
      setMyUsername(myProfile?.username || null);

      // Fetch friends
      const { data: friendships } = await supabase
        .from("friendship")
        .select("*")
        .or(`user_id_a.eq.${user.id},user_id_b.eq.${user.id}`);

      const friendUserIds = (friendships || []).map((f) =>
        f.user_id_a === user.id ? f.user_id_b : f.user_id_a
      );

      if (friendUserIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, username, avatar_url, last_active_at")
          .in("user_id", friendUserIds);

        const friendsWithProfiles = (friendships || []).map((f) => {
          const friendUserId = f.user_id_a === user.id ? f.user_id_b : f.user_id_a;
          const profile = profiles?.find((p) => p.user_id === friendUserId);
          return {
            friendship_id: f.id,
            user_id: friendUserId,
            username: profile?.username || null,
            avatar_url: profile?.avatar_url || null,
            last_active_at: profile?.last_active_at || null,
          };
        });
        setFriends(friendsWithProfiles);
      } else {
        setFriends([]);
      }

      // Fetch pending requests
      const { data: requestsData } = await supabase
        .from("friend_request")
        .select("*")
        .eq("receiver_user_id", user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      const requestsWithProfiles = await Promise.all(
        (requestsData || []).map(async (request) => {
          const { data: senderProfile } = await supabase
            .from("profiles")
            .select("username, avatar_url")
            .eq("user_id", request.sender_user_id)
            .maybeSingle();

          return {
            ...request,
            sender_profile: senderProfile,
          };
        })
      );

      setRequests(requestsWithProfiles);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (requestId: string) => {
    setProcessingId(requestId);
    try {
      const { error } = await supabase.rpc("accept_friend_request", {
        request_id: requestId,
      });
      if (error) throw error;
      toast.success("Friend request accepted!");
      fetchData();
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
      toast.success("Request declined");
      fetchData();
    } catch (err) {
      console.error("Error declining request:", err);
      toast.error("Failed to decline request");
    } finally {
      setProcessingId(null);
    }
  };

  const handleSendRequestByCode = async (code: string) => {
    setSendingRequest(true);
    try {
      const { data, error } = await supabase.rpc("get_user_by_friend_code", { code });
      if (error) throw error;
      if (!data || data.length === 0) {
        toast.error("No user found with that code");
        return;
      }

      const targetUser = data[0];
      
      // Check if already friends
      const { data: existingFriendship } = await supabase
        .from("friendship")
        .select("id")
        .or(`and(user_id_a.eq.${currentUserId},user_id_b.eq.${targetUser.user_id}),and(user_id_a.eq.${targetUser.user_id},user_id_b.eq.${currentUserId})`)
        .maybeSingle();

      if (existingFriendship) {
        toast.info("You're already friends!");
        return;
      }

      // Check if request already pending
      const { data: existingRequest } = await supabase
        .from("friend_request")
        .select("id")
        .eq("sender_user_id", currentUserId)
        .eq("receiver_user_id", targetUser.user_id)
        .eq("status", "pending")
        .maybeSingle();

      if (existingRequest) {
        toast.info("Request already sent!");
        return;
      }

      const { error: sendError } = await supabase
        .from("friend_request")
        .insert({
          sender_user_id: currentUserId,
          receiver_user_id: targetUser.user_id,
        });

      if (sendError) throw sendError;
      toast.success(`Friend request sent to @${targetUser.username}!`);
      setAddMethod(null);
    } catch (err) {
      console.error("Error sending request:", err);
      toast.error("Failed to send request");
    } finally {
      setSendingRequest(false);
    }
  };

  const handleSendRequestByUsername = async (userId: string, username: string) => {
    try {
      // Check if already friends
      const { data: existingFriendship } = await supabase
        .from("friendship")
        .select("id")
        .or(`and(user_id_a.eq.${currentUserId},user_id_b.eq.${userId}),and(user_id_a.eq.${userId},user_id_b.eq.${currentUserId})`)
        .maybeSingle();

      if (existingFriendship) {
        toast.info("You're already friends!");
        return;
      }

      // Check if request already pending
      const { data: existingRequest } = await supabase
        .from("friend_request")
        .select("id")
        .eq("sender_user_id", currentUserId)
        .eq("receiver_user_id", userId)
        .eq("status", "pending")
        .maybeSingle();

      if (existingRequest) {
        toast.info("Request already sent!");
        return;
      }

      const { error } = await supabase
        .from("friend_request")
        .insert({
          sender_user_id: currentUserId,
          receiver_user_id: userId,
        });

      if (error) throw error;
      toast.success(`Friend request sent to @${username}!`);
    } catch (err) {
      console.error("Error sending request:", err);
      toast.error("Failed to send request");
    }
  };

  const getActiveStatus = (lastActiveAt: string | null) => {
    if (!lastActiveAt) return "Offline";
    const lastActive = new Date(lastActiveAt);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - lastActive.getTime()) / (1000 * 60));
    
    if (diffMinutes < 5) return "Active now";
    if (diffMinutes < 60) return `Active ${diffMinutes}m ago`;
    return "Offline";
  };

  const handleFriendRemoved = () => {
    setSelectedFriend(null);
    fetchData();
  };

  const handleSaveUsername = async () => {
    const trimmed = newUsername.trim().toLowerCase();
    
    // Validate format
    if (!/^[a-z0-9_]{3,20}$/.test(trimmed)) {
      setUsernameError("3-20 characters, lowercase letters, numbers, and underscores only");
      return;
    }

    setSavingUsername(true);
    setUsernameError(null);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ username: trimmed })
        .eq("user_id", currentUserId);

      if (error) {
        if (error.message.includes("Username can only be set once")) {
          setUsernameError("Username can only be set once");
        } else {
          throw error;
        }
        return;
      }

      setMyUsername(trimmed);
      setEditingUsername(false);
      setNewUsername("");
      toast.success("Username saved!");
    } catch (err) {
      console.error("Error saving username:", err);
      toast.error("Failed to save username");
    } finally {
      setSavingUsername(false);
    }
  };

  if (selectedFriend) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl">
          <FriendProfile
            friend={selectedFriend}
            onBack={() => setSelectedFriend(null)}
            onRemoved={handleFriendRemoved}
          />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl">
        <SheetHeader className="pb-4">
          <SheetTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Friends
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="h-[calc(85vh-100px)]">
          <div className="space-y-6 pb-8">
            {/* Username Section */}
            <div className="space-y-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <AtSign className="h-4 w-4" />
                Your Username
              </h3>
              
              {!myUsername && !editingUsername ? (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                    <div className="space-y-2 flex-1">
                      <p className="text-sm text-foreground">
                        Set a username so friends can find you
                      </p>
                      <Button
                        size="sm"
                        onClick={() => setEditingUsername(true)}
                      >
                        Set Username
                      </Button>
                    </div>
                  </div>
                </div>
              ) : editingUsername ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
                      <Input
                        value={newUsername}
                        onChange={(e) => {
                          setNewUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""));
                          setUsernameError(null);
                        }}
                        placeholder="username"
                        className="pl-8"
                        maxLength={20}
                      />
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditingUsername(false);
                        setNewUsername("");
                        setUsernameError(null);
                      }}
                      disabled={savingUsername}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      onClick={handleSaveUsername}
                      disabled={savingUsername || !newUsername.trim()}
                    >
                      {savingUsername ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  {usernameError && (
                    <p className="text-xs text-destructive">{usernameError}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    3-20 characters, lowercase letters, numbers, and underscores only
                  </p>
                </div>
              ) : (
                <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-2">
                    <span className="text-foreground font-medium">@{myUsername}</span>
                    <Badge variant="secondary" className="text-xs">Set</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Cannot be changed
                  </p>
                </div>
              )}
            </div>

            {/* Friend Requests Section */}
            {requests.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-foreground">Friend Requests</h3>
                  <Badge variant="secondary">{requests.length}</Badge>
                </div>
                <div className="space-y-2">
                  {requests.map((request) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={request.sender_profile?.avatar_url || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {request.sender_profile?.username?.charAt(0).toUpperCase() || "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-foreground">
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
                </div>
              </div>
            )}

            {requests.length === 0 && !loading && (
              <div className="text-center py-3 text-sm text-muted-foreground">
                No pending requests
              </div>
            )}

            {/* Add Friend Section */}
            <div className="space-y-3">
              <h3 className="font-semibold text-foreground">Add Friend</h3>
              
              {!addMethod ? (
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant="outline"
                    className="flex flex-col h-20 gap-2"
                    onClick={() => setAddMethod("qr")}
                  >
                    <QrCode className="h-5 w-5" />
                    <span className="text-xs">My QR</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex flex-col h-20 gap-2"
                    onClick={() => setAddMethod("code")}
                  >
                    <Hash className="h-5 w-5" />
                    <span className="text-xs">Enter Code</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex flex-col h-20 gap-2"
                    onClick={() => setAddMethod("search")}
                  >
                    <Search className="h-5 w-5" />
                    <span className="text-xs">Search</span>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setAddMethod(null)}
                  >
                    ← Back
                  </Button>
                  
                  {addMethod === "qr" && myFriendCode && (
                    <QRCodeDisplay friendCode={myFriendCode} username={myUsername || undefined} />
                  )}
                  
                  {addMethod === "code" && (
                    <FriendCodeInput
                      onSubmit={handleSendRequestByCode}
                      isLoading={sendingRequest}
                    />
                  )}
                  
                  {addMethod === "search" && (
                    <UsernameSearch onSendRequest={handleSendRequestByUsername} />
                  )}
                </div>
              )}
            </div>

            {/* Friends List Section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-foreground">Friends</h3>
                <Badge variant="secondary">{friends.length}</Badge>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : friends.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No friends yet</p>
                  <p className="text-xs">Add friends using the options above</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {friends.map((friend) => {
                    const status = getActiveStatus(friend.last_active_at);
                    const isActive = status === "Active now";
                    
                    return (
                      <button
                        key={friend.friendship_id}
                        onClick={() => setSelectedFriend(friend)}
                        className="w-full flex items-center justify-between p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={friend.avatar_url || undefined} />
                              <AvatarFallback className="bg-primary/10 text-primary">
                                {friend.username?.charAt(0).toUpperCase() || "?"}
                              </AvatarFallback>
                            </Avatar>
                            {isActive && (
                              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-background" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">
                              @{friend.username || "Unknown"}
                            </p>
                            <p className={`text-xs ${isActive ? 'text-green-600' : 'text-muted-foreground'}`}>
                              {status}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
