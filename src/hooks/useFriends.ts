import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface FriendProfile {
  user_id: string;
  username: string | null;
  avatar_url: string | null;
  last_active_at: string | null;
  approximate_lat: number | null;
  approximate_lng: number | null;
}

export interface FriendRequest {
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

export interface UserProfile {
  user_id: string;
  username: string | null;
  friend_code: string | null;
  avatar_url: string | null;
  show_on_map: boolean;
  share_location_with_friends: boolean;
}

export function useFriends() {
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMyProfile = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from("profiles")
      .select("user_id, username, friend_code, avatar_url, show_on_map, share_location_with_friends")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Error fetching profile:", error);
      return null;
    }

    setMyProfile(data);
    return data;
  }, []);

  const fetchVisibleFriends = useCallback(async () => {
    const { data, error } = await supabase.rpc("get_visible_friends");
    
    if (error) {
      console.error("Error fetching visible friends:", error);
      return [];
    }
    
    setFriends(data || []);
    return data || [];
  }, []);

  const fetchPendingRequests = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Fetch incoming pending requests
    const { data: incoming, error: incomingError } = await supabase
      .from("friend_request")
      .select("*")
      .eq("receiver_user_id", user.id)
      .eq("status", "pending");

    if (incomingError) {
      console.error("Error fetching pending requests:", incomingError);
      return;
    }

    // Fetch sender profiles for incoming requests
    const requestsWithProfiles = await Promise.all(
      (incoming || []).map(async (request) => {
        const { data: senderProfile } = await supabase
          .from("profiles")
          .select("username, avatar_url")
          .eq("user_id", request.sender_user_id)
          .maybeSingle();
        
        return {
          ...request,
          status: request.status as FriendRequest["status"],
          sender_profile: senderProfile || undefined,
        };
      })
    );

    setPendingRequests(requestsWithProfiles);

    // Fetch sent pending requests
    const { data: sent, error: sentError } = await supabase
      .from("friend_request")
      .select("*")
      .eq("sender_user_id", user.id)
      .eq("status", "pending");

    if (sentError) {
      console.error("Error fetching sent requests:", sentError);
      return;
    }

    const sentWithProfiles = await Promise.all(
      (sent || []).map(async (request) => {
        const { data: receiverProfile } = await supabase
          .from("profiles")
          .select("username, avatar_url")
          .eq("user_id", request.receiver_user_id)
          .maybeSingle();
        
        return {
          ...request,
          status: request.status as FriendRequest["status"],
          receiver_profile: receiverProfile || undefined,
        };
      })
    );

    setSentRequests(sentWithProfiles);
  }, []);

  const sendFriendRequest = useCallback(async (receiverUserId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast({ title: "Please log in", variant: "destructive" });
      return false;
    }

    if (user.id === receiverUserId) {
      toast({ title: "You can't add yourself", variant: "destructive" });
      return false;
    }

    const { error } = await supabase
      .from("friend_request")
      .insert({
        sender_user_id: user.id,
        receiver_user_id: receiverUserId,
      });

    if (error) {
      if (error.code === "23505") {
        toast({ title: "Request already sent", variant: "destructive" });
      } else {
        console.error("Error sending friend request:", error);
        toast({ title: "Error sending request", variant: "destructive" });
      }
      return false;
    }

    toast({ title: "Friend request sent!" });
    await fetchPendingRequests();
    return true;
  }, [fetchPendingRequests]);

  const acceptRequest = useCallback(async (requestId: string) => {
    const { data, error } = await supabase.rpc("accept_friend_request", {
      request_id: requestId,
    });

    if (error) {
      console.error("Error accepting request:", error);
      toast({ title: "Error accepting request", variant: "destructive" });
      return false;
    }

    toast({ title: "Friend added!" });
    await Promise.all([fetchPendingRequests(), fetchVisibleFriends()]);
    return true;
  }, [fetchPendingRequests, fetchVisibleFriends]);

  const declineRequest = useCallback(async (requestId: string) => {
    const { error } = await supabase
      .from("friend_request")
      .update({ status: "declined" })
      .eq("id", requestId);

    if (error) {
      console.error("Error declining request:", error);
      toast({ title: "Error declining request", variant: "destructive" });
      return false;
    }

    toast({ title: "Request declined" });
    await fetchPendingRequests();
    return true;
  }, [fetchPendingRequests]);

  const cancelRequest = useCallback(async (requestId: string) => {
    const { error } = await supabase
      .from("friend_request")
      .delete()
      .eq("id", requestId);

    if (error) {
      console.error("Error cancelling request:", error);
      toast({ title: "Error cancelling request", variant: "destructive" });
      return false;
    }

    toast({ title: "Request cancelled" });
    await fetchPendingRequests();
    return true;
  }, [fetchPendingRequests]);

  const searchByFriendCode = useCallback(async (code: string) => {
    const { data, error } = await supabase.rpc("get_user_by_friend_code", {
      code: code.toUpperCase(),
    });

    if (error) {
      console.error("Error searching by friend code:", error);
      return null;
    }

    return data?.[0] || null;
  }, []);

  const searchByUsername = useCallback(async (searchTerm: string) => {
    const { data, error } = await supabase.rpc("search_users_by_username", {
      search_term: searchTerm,
    });

    if (error) {
      console.error("Error searching by username:", error);
      return [];
    }

    return data || [];
  }, []);

  const updatePrivacySettings = useCallback(async (settings: {
    show_on_map?: boolean;
    share_location_with_friends?: boolean;
  }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { error } = await supabase
      .from("profiles")
      .update(settings)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error updating privacy settings:", error);
      toast({ title: "Error updating settings", variant: "destructive" });
      return false;
    }

    await fetchMyProfile();
    return true;
  }, [fetchMyProfile]);

  const updateLocation = useCallback(async (lat: number, lng: number) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    // Round to 2 decimal places for approximate location (~1km grid)
    const approximate_lat = Math.round(lat * 100) / 100;
    const approximate_lng = Math.round(lng * 100) / 100;

    const { error } = await supabase
      .from("profiles")
      .update({
        approximate_lat,
        approximate_lng,
        last_active_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (error) {
      console.error("Error updating location:", error);
      return false;
    }

    return true;
  }, []);

  const updateUsername = useCallback(async (username: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const normalized = username.toLowerCase().trim();
    
    const { error } = await supabase
      .from("profiles")
      .update({ username: normalized })
      .eq("user_id", user.id);

    if (error) {
      if (error.code === "23505") {
        toast({ title: "Username already taken", variant: "destructive" });
      } else {
        console.error("Error updating username:", error);
        toast({ title: "Error updating username", variant: "destructive" });
      }
      return false;
    }

    await fetchMyProfile();
    toast({ title: "Username updated!" });
    return true;
  }, [fetchMyProfile]);

  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      await Promise.all([
        fetchMyProfile(),
        fetchVisibleFriends(),
        fetchPendingRequests(),
      ]);
      setLoading(false);
    };

    initialize();
  }, [fetchMyProfile, fetchVisibleFriends, fetchPendingRequests]);

  return {
    friends,
    pendingRequests,
    sentRequests,
    myProfile,
    loading,
    sendFriendRequest,
    acceptRequest,
    declineRequest,
    cancelRequest,
    searchByFriendCode,
    searchByUsername,
    updatePrivacySettings,
    updateLocation,
    updateUsername,
    refreshFriends: fetchVisibleFriends,
    refreshRequests: fetchPendingRequests,
    refreshProfile: fetchMyProfile,
  };
}
