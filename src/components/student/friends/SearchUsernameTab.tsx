import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, UserPlus, User, Search } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

interface SearchUsernameTabProps {
  onSearchByUsername: (term: string) => Promise<any[]>;
  onSendRequest: (userId: string) => void;
}

export function SearchUsernameTab({ onSearchByUsername, onSendRequest }: SearchUsernameTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<
    Array<{ user_id: string; username: string | null; avatar_url: string | null }>
  >([]);

  const debouncedSearch = useDebounce(searchTerm, 300);

  useEffect(() => {
    const search = async () => {
      if (debouncedSearch.length < 2) {
        setResults([]);
        return;
      }

      setLoading(true);
      const users = await onSearchByUsername(debouncedSearch);
      setResults(users);
      setLoading(false);
    };

    search();
  }, [debouncedSearch, onSearchByUsername]);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm text-muted-foreground">Search by Username</label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value.toLowerCase())}
            placeholder="username"
            className="pl-10"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Type at least 2 characters to search
        </p>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-2">
          {results.map((user) => (
            <div
              key={user.user_id}
              className="flex items-center gap-3 bg-muted rounded-xl p-3"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt=""
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-primary" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">
                  @{user.username}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onSendRequest(user.user_id)}
                className="shrink-0"
              >
                <UserPlus className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {!loading && searchTerm.length >= 2 && results.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No users found matching "{searchTerm}"
        </div>
      )}
    </div>
  );
}
