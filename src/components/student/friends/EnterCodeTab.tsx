import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, UserPlus, User } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface EnterCodeTabProps {
  onSearchByCode: (code: string) => Promise<any>;
  onSendRequest: (userId: string) => void;
}

export function EnterCodeTab({ onSearchByCode, onSendRequest }: EnterCodeTabProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [foundUser, setFoundUser] = useState<{
    user_id: string;
    username: string | null;
    avatar_url: string | null;
  } | null>(null);

  const handleSearch = async () => {
    if (code.length < 6) {
      toast({ title: "Enter a 6-character code", variant: "destructive" });
      return;
    }

    setLoading(true);
    setFoundUser(null);

    const user = await onSearchByCode(code.toUpperCase());
    
    setLoading(false);

    if (user) {
      setFoundUser(user);
    } else {
      toast({ title: "No user found with that code", variant: "destructive" });
    }
  };

  const handleCodeChange = (value: string) => {
    // Only allow alphanumeric, uppercase, max 6 chars
    const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    setCode(cleaned);
    setFoundUser(null);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label className="text-sm text-muted-foreground">Enter Friend Code</label>
        <div className="flex gap-2">
          <Input
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            placeholder="ABC123"
            className="font-mono text-lg tracking-widest uppercase"
            maxLength={6}
          />
          <Button onClick={handleSearch} disabled={code.length < 6 || loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Find"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Enter the 6-character code from your friend's profile
        </p>
      </div>

      {foundUser && (
        <div className="bg-muted rounded-2xl p-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              {foundUser.avatar_url ? (
                <img
                  src={foundUser.avatar_url}
                  alt=""
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <User className="w-6 h-6 text-primary" />
              )}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-foreground">
                {foundUser.username ? `@${foundUser.username}` : "User found"}
              </p>
              <p className="text-sm text-muted-foreground">
                Send a friend request to connect
              </p>
            </div>
          </div>
          <Button
            onClick={() => onSendRequest(foundUser.user_id)}
            className="w-full mt-4 gap-2"
          >
            <UserPlus className="w-4 h-4" />
            Send Friend Request
          </Button>
        </div>
      )}
    </div>
  );
}
