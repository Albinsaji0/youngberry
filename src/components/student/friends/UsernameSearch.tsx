import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, UserPlus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface SearchResult {
  user_id: string;
  username: string;
  avatar_url: string | null;
}

interface UsernameSearchProps {
  onSendRequest: (userId: string, username: string) => Promise<void>;
  isLoading?: boolean;
}

export function UsernameSearch({ onSendRequest, isLoading }: UsernameSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [sendingTo, setSendingTo] = useState<string | null>(null);

  useEffect(() => {
    const searchUsers = async () => {
      if (query.trim().length < 2) {
        setResults([]);
        return;
      }

      setSearching(true);
      try {
        const { data, error } = await supabase.rpc("search_users_by_username", {
          search_term: query.trim().toLowerCase(),
        });

        if (error) throw error;
        setResults(data || []);
      } catch (err) {
        console.error("Search error:", err);
        setResults([]);
      } finally {
        setSearching(false);
      }
    };

    const debounce = setTimeout(searchUsers, 300);
    return () => clearTimeout(debounce);
  }, [query]);

  const handleSendRequest = async (user: SearchResult) => {
    setSendingTo(user.user_id);
    try {
      await onSendRequest(user.user_id, user.username);
    } finally {
      setSendingTo(null);
    }
  };

  return (
    <Card className="bg-card/50 border-border/50">
      <CardContent className="pt-6 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by username..."
            className="pl-10"
          />
        </div>

        {searching && (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {!searching && query.length >= 2 && results.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No users found
          </p>
        )}

        {results.length > 0 && (
          <div className="space-y-2">
            {results.map((user) => (
              <div
                key={user.user_id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={user.avatar_url || undefined} />
                    <AvatarFallback>
                      {user.username?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium">@{user.username}</span>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleSendRequest(user)}
                  disabled={isLoading || sendingTo === user.user_id}
                >
                  {sendingTo === user.user_id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}

        {query.length < 2 && (
          <p className="text-xs text-muted-foreground text-center">
            Enter at least 2 characters to search
          </p>
        )}
      </CardContent>
    </Card>
  );
}
