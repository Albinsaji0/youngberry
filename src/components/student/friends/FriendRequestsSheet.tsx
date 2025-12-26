import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { User, Check, X, Clock, Loader2 } from "lucide-react";
import { useState } from "react";
import type { FriendRequest } from "@/hooks/useFriends";

interface FriendRequestsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pendingRequests: FriendRequest[];
  sentRequests: FriendRequest[];
  onAccept: (requestId: string) => Promise<boolean>;
  onDecline: (requestId: string) => Promise<boolean>;
  onCancel: (requestId: string) => Promise<boolean>;
}

export function FriendRequestsSheet({
  open,
  onOpenChange,
  pendingRequests,
  sentRequests,
  onAccept,
  onDecline,
  onCancel,
}: FriendRequestsSheetProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleAction = async (
    action: (id: string) => Promise<boolean>,
    id: string
  ) => {
    setLoadingId(id);
    await action(id);
    setLoadingId(null);
  };

  const hasContent = pendingRequests.length > 0 || sentRequests.length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[70vh] rounded-t-3xl">
        <SheetHeader className="pb-4">
          <SheetTitle className="text-xl">Friend Requests</SheetTitle>
        </SheetHeader>

        <div className="space-y-6 pb-20 overflow-y-auto">
          {!hasContent && (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Clock className="w-12 h-12 mb-4 opacity-50" />
              <p className="text-center">No pending requests</p>
            </div>
          )}

          {/* Incoming Requests */}
          {pendingRequests.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                Incoming ({pendingRequests.length})
              </h3>
              {pendingRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex items-center gap-3 bg-muted rounded-xl p-4"
                >
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    {request.sender_profile?.avatar_url ? (
                      <img
                        src={request.sender_profile.avatar_url}
                        alt=""
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {request.sender_profile?.username
                        ? `@${request.sender_profile.username}`
                        : "Someone"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Wants to be your friend
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      className="rounded-full"
                      disabled={loadingId === request.id}
                      onClick={() => handleAction(onDecline, request.id)}
                    >
                      {loadingId === request.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <X className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      size="icon"
                      className="rounded-full"
                      disabled={loadingId === request.id}
                      onClick={() => handleAction(onAccept, request.id)}
                    >
                      {loadingId === request.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Sent Requests */}
          {sentRequests.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                Sent ({sentRequests.length})
              </h3>
              {sentRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex items-center gap-3 bg-muted rounded-xl p-4"
                >
                  <div className="w-12 h-12 rounded-full bg-muted-foreground/10 flex items-center justify-center">
                    {request.receiver_profile?.avatar_url ? (
                      <img
                        src={request.receiver_profile.avatar_url}
                        alt=""
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {request.receiver_profile?.username
                        ? `@${request.receiver_profile.username}`
                        : "User"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Request pending...
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-muted-foreground"
                    disabled={loadingId === request.id}
                    onClick={() => handleAction(onCancel, request.id)}
                  >
                    {loadingId === request.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Cancel"
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
