import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BottomNav } from "@/components/student/BottomNav";
import { QRCodeDisplay } from "@/components/student/friends/QRCodeDisplay";
import { QRScanner } from "@/components/student/friends/QRScanner";
import { FriendCodeInput } from "@/components/student/friends/FriendCodeInput";
import { UsernameSearch } from "@/components/student/friends/UsernameSearch";
import { FriendRequestsList } from "@/components/student/friends/FriendRequestsList";
import { FriendsList } from "@/components/student/friends/FriendsList";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, QrCode, Hash, Search, Users } from "lucide-react";

export default function Friends() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<{
    friend_code: string | null;
    username: string | null;
  } | null>(null);
  const [sendingRequest, setSendingRequest] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
          .from("profiles")
          .select("friend_code, username")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;
        setProfile(data);
      } catch (err) {
        console.error("Error fetching profile:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const sendFriendRequest = async (receiverUserId: string) => {
    setSendingRequest(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      if (receiverUserId === user.id) {
        toast.error("You can't add yourself as a friend");
        return;
      }

      // Check if already friends
      const { data: existingFriendship } = await supabase
        .from("friendship")
        .select("id")
        .or(
          `and(user_id_a.eq.${user.id},user_id_b.eq.${receiverUserId}),and(user_id_a.eq.${receiverUserId},user_id_b.eq.${user.id})`
        )
        .maybeSingle();

      if (existingFriendship) {
        toast.info("You're already friends!");
        return;
      }

      // Check for existing pending request
      const { data: existingRequest } = await supabase
        .from("friend_request")
        .select("id, sender_user_id")
        .or(
          `and(sender_user_id.eq.${user.id},receiver_user_id.eq.${receiverUserId}),and(sender_user_id.eq.${receiverUserId},receiver_user_id.eq.${user.id})`
        )
        .eq("status", "pending")
        .maybeSingle();

      if (existingRequest) {
        if (existingRequest.sender_user_id === user.id) {
          toast.info("You already sent a request to this user");
        } else {
          toast.info("This user already sent you a request - check your requests!");
        }
        return;
      }

      // Send the request
      const { error } = await supabase.from("friend_request").insert({
        sender_user_id: user.id,
        receiver_user_id: receiverUserId,
      });

      if (error) throw error;

      toast.success("Friend request sent!");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      console.error("Error sending request:", err);
      toast.error("Failed to send friend request");
    } finally {
      setSendingRequest(false);
    }
  };

  const handleQRScan = async (code: string) => {
    // The QR code contains the friend code
    await handleFriendCode(code);
  };

  const handleFriendCode = async (code: string) => {
    setSendingRequest(true);
    try {
      const { data, error } = await supabase.rpc("get_user_by_friend_code", {
        code: code.toUpperCase(),
      });

      if (error) throw error;

      if (!data || data.length === 0) {
        toast.error("Friend code not found");
        return;
      }

      await sendFriendRequest(data[0].user_id);
    } catch (err) {
      console.error("Error with friend code:", err);
      toast.error("Invalid friend code");
    } finally {
      setSendingRequest(false);
    }
  };

  const handleUsernameRequest = async (userId: string, username: string) => {
    await sendFriendRequest(userId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto p-4 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Friends</h1>
          <p className="text-muted-foreground text-sm">
            Connect with friends on campus
          </p>
        </div>

        {/* My QR Code */}
        {profile?.friend_code && (
          <QRCodeDisplay
            friendCode={profile.friend_code}
            username={profile.username || undefined}
          />
        )}

        {/* Friend Requests */}
        <FriendRequestsList
          key={`requests-${refreshKey}`}
          onRequestHandled={() => setRefreshKey((k) => k + 1)}
        />

        {/* Add Friend Tabs */}
        <Tabs defaultValue="scan" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="scan" className="gap-2">
              <QrCode className="h-4 w-4" />
              <span className="hidden sm:inline">Scan</span>
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-2">
              <Hash className="h-4 w-4" />
              <span className="hidden sm:inline">Code</span>
            </TabsTrigger>
            <TabsTrigger value="search" className="gap-2">
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scan" className="mt-4">
            <QRScanner
              onScan={handleQRScan}
              onError={(error) => toast.error(error)}
            />
          </TabsContent>

          <TabsContent value="code" className="mt-4">
            <FriendCodeInput
              onSubmit={handleFriendCode}
              isLoading={sendingRequest}
            />
          </TabsContent>

          <TabsContent value="search" className="mt-4">
            <UsernameSearch
              onSendRequest={handleUsernameRequest}
              isLoading={sendingRequest}
            />
          </TabsContent>
        </Tabs>

        {/* Friends List */}
        <FriendsList key={`friends-${refreshKey}`} />
      </div>

      <BottomNav />
    </div>
  );
}
