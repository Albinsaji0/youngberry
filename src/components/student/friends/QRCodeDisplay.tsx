import { QRCodeSVG } from "qrcode.react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface QRCodeDisplayProps {
  friendCode: string;
  username?: string;
}

export function QRCodeDisplay({ friendCode, username }: QRCodeDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(friendCode);
      setCopied(true);
      toast.success("Friend code copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <Card className="bg-card/50 border-border/50">
      <CardContent className="pt-6 flex flex-col items-center gap-4">
        <div className="bg-white p-4 rounded-xl">
          <QRCodeSVG
            value={friendCode}
            size={180}
            level="M"
            includeMargin={false}
          />
        </div>
        
        <div className="text-center">
          {username && (
            <p className="text-sm text-muted-foreground mb-1">@{username}</p>
          )}
          <div className="flex items-center gap-2">
            <span className="font-mono text-xl font-bold tracking-wider">
              {friendCode}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleCopy}
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Share this code with friends to connect
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
