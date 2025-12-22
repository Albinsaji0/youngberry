import { MapPin, GraduationCap } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface StudentIdentityBannerProps {
  city?: string | null;
}

export function StudentIdentityBanner({ city }: StudentIdentityBannerProps) {
  const [university, setUniversity] = useState<string | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("profiles")
      .select("university")
      .eq("user_id", user.id)
      .maybeSingle();

    if (data?.university) {
      setUniversity(data.university);
    }
  };

  return (
    <div className="bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg px-4 py-3 flex items-center gap-3">
      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
        <GraduationCap className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Verified Student</span>
          <svg
            className="h-4 w-4 text-primary"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {university && <span>{university}</span>}
          {city && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {city}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}