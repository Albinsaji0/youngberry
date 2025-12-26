import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { UserPlus, Loader2 } from "lucide-react";

interface FriendCodeInputProps {
  onSubmit: (code: string) => Promise<void>;
  isLoading?: boolean;
}

export function FriendCodeInput({ onSubmit, isLoading }: FriendCodeInputProps) {
  const [code, setCode] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length >= 4) {
      await onSubmit(code.trim().toUpperCase());
    }
  };

  return (
    <Card className="bg-card/50 border-border/50">
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Enter Friend Code</label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. ABC123"
              className="font-mono text-lg tracking-wider text-center uppercase"
              maxLength={10}
            />
            <p className="text-xs text-muted-foreground text-center">
              Ask your friend for their 6-character code
            </p>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={code.trim().length < 4 || isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Finding...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4 mr-2" />
                Send Friend Request
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
