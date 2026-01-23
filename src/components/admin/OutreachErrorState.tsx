import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw, LogIn, WifiOff, ShieldX } from "lucide-react";
import { parseSupabaseError } from "@/lib/supabaseErrors";
import { useNavigate } from "react-router-dom";

interface OutreachErrorStateProps {
  error: Error | null;
  onRetry?: () => void;
  compact?: boolean;
}

export function OutreachErrorState({ error, onRetry, compact = false }: OutreachErrorStateProps) {
  const navigate = useNavigate();
  const parsed = error ? parseSupabaseError(error) : null;

  if (!error || !parsed) return null;

  const getIcon = () => {
    if (parsed.isRLS) return <ShieldX className="h-5 w-5" />;
    if (parsed.isAuth) return <LogIn className="h-5 w-5" />;
    if (parsed.isNetwork) return <WifiOff className="h-5 w-5" />;
    return <AlertCircle className="h-5 w-5" />;
  };

  const getVariant = (): "default" | "destructive" => {
    return parsed.isNetwork ? "default" : "destructive";
  };

  if (compact) {
    return (
      <div className="p-4 text-center space-y-3">
        <div className="flex items-center justify-center gap-2 text-destructive">
          {getIcon()}
          <span className="text-sm font-medium">{parsed.title}</span>
        </div>
        <p className="text-sm text-muted-foreground">{parsed.message}</p>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        )}
      </div>
    );
  }

  return (
    <Alert variant={getVariant()} className="my-4">
      {getIcon()}
      <AlertTitle>{parsed.title}</AlertTitle>
      <AlertDescription className="mt-2">
        <p>{parsed.message}</p>
        <div className="flex gap-2 mt-4">
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          )}
          {parsed.isAuth && (
            <Button size="sm" onClick={() => navigate("/login")}>
              <LogIn className="h-4 w-4 mr-2" />
              Log In
            </Button>
          )}
        </div>
      </AlertDescription>
    </Alert>
  );
}

/**
 * Inline error banner for forms/actions
 */
interface InlineErrorProps {
  error: Error | string | null;
  className?: string;
}

export function InlineError({ error, className }: InlineErrorProps) {
  if (!error) return null;

  const message = typeof error === "string" ? error : error.message;
  const parsed = parseSupabaseError(error);

  return (
    <div className={`flex items-center gap-2 text-sm text-destructive ${className}`}>
      <AlertCircle className="h-4 w-4 shrink-0" />
      <span>{parsed.isRLS ? parsed.message : message}</span>
    </div>
  );
}
