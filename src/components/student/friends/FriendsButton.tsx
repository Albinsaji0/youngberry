import { useState } from "react";
import { Button } from "@/components/ui/button";
import { UserPlus, Users, Bell } from "lucide-react";
import { AddFriendSheet } from "./AddFriendSheet";
import { FriendRequestsSheet } from "./FriendRequestsSheet";
import { useFriends } from "@/hooks/useFriends";
import { cn } from "@/lib/utils";

export function FriendsButton() {
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showRequests, setShowRequests] = useState(false);

  const {
    myProfile,
    pendingRequests,
    sentRequests,
    sendFriendRequest,
    acceptRequest,
    declineRequest,
    cancelRequest,
    searchByFriendCode,
    searchByUsername,
  } = useFriends();

  const hasPendingRequests = pendingRequests.length > 0;

  return (
    <>
      <div className="fixed top-4 left-4 z-[1000] flex gap-2">
        {/* Add Friend Button */}
        <Button
          variant="secondary"
          size="icon"
          className="rounded-full shadow-lg"
          onClick={() => setShowAddFriend(true)}
        >
          <UserPlus className="w-5 h-5" />
        </Button>

        {/* Friend Requests Button */}
        <Button
          variant="secondary"
          size="icon"
          className={cn(
            "rounded-full shadow-lg relative",
            hasPendingRequests && "ring-2 ring-primary ring-offset-2"
          )}
          onClick={() => setShowRequests(true)}
        >
          <Users className="w-5 h-5" />
          {hasPendingRequests && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center">
              {pendingRequests.length}
            </span>
          )}
        </Button>
      </div>

      {/* Add Friend Sheet */}
      <AddFriendSheet
        open={showAddFriend}
        onOpenChange={setShowAddFriend}
        myFriendCode={myProfile?.friend_code || null}
        myUsername={myProfile?.username || null}
        onSendRequest={sendFriendRequest}
        onSearchByCode={searchByFriendCode}
        onSearchByUsername={searchByUsername}
      />

      {/* Friend Requests Sheet */}
      <FriendRequestsSheet
        open={showRequests}
        onOpenChange={setShowRequests}
        pendingRequests={pendingRequests}
        sentRequests={sentRequests}
        onAccept={acceptRequest}
        onDecline={declineRequest}
        onCancel={cancelRequest}
      />
    </>
  );
}
