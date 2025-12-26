import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Copy, Share2, Check } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface MyCodeTabProps {
  friendCode: string | null;
  username: string | null;
}

export function MyCodeTab({ friendCode, username }: MyCodeTabProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUsername, setCopiedUsername] = useState(false);

  const copyToClipboard = async (text: string, type: "code" | "username") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
      } else {
        setCopiedUsername(true);
        setTimeout(() => setCopiedUsername(false), 2000);
      }
      toast({ title: "Copied!" });
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const share = async () => {
    const shareData = {
      title: "Add me on the app!",
      text: `Add me as a friend!\n\nFriend code: ${friendCode}${username ? `\nUsername: @${username}` : ""}`,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.text);
        toast({ title: "Copied to clipboard!" });
      }
    } catch {
      // User cancelled share
    }
  };

  if (!friendCode) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        Loading your friend code...
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-6">
      {/* QR Code */}
      <div className="bg-white p-6 rounded-2xl shadow-lg border border-border">
        <QRCodeSVG
          value={friendCode}
          size={200}
          level="M"
          includeMargin
          className="rounded-lg"
        />
      </div>

      {/* Friend Code */}
      <div className="w-full max-w-xs">
        <label className="text-sm text-muted-foreground mb-1 block">Friend Code</label>
        <div className="flex items-center gap-2 bg-muted rounded-xl px-4 py-3">
          <span className="flex-1 font-mono text-lg font-semibold tracking-wider text-foreground">
            {friendCode}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => copyToClipboard(friendCode, "code")}
          >
            {copiedCode ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Username */}
      {username && (
        <div className="w-full max-w-xs">
          <label className="text-sm text-muted-foreground mb-1 block">Username</label>
          <div className="flex items-center gap-2 bg-muted rounded-xl px-4 py-3">
            <span className="flex-1 text-foreground">@{username}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => copyToClipboard(username, "username")}
            >
              {copiedUsername ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Share Button */}
      <Button onClick={share} className="w-full max-w-xs gap-2">
        <Share2 className="w-4 h-4" />
        Share My Code
      </Button>
    </div>
  );
}
