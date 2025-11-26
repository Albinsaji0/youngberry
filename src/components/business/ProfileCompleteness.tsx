import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface Business {
  logo_url: string | null;
  banner_url: string | null;
  address: string | null;
  city: string | null;
  postcode: string | null;
  postcode_area: string | null;
  category: string | null;
  tags: string[] | null;
  opening_hours: any;
  phone_number: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface ProfileCompletenessProps {
  business: Business;
}

export function ProfileCompleteness({ business }: ProfileCompletenessProps) {
  const navigate = useNavigate();

  const checks = [
    { field: "logo_url", label: "Add a logo", value: business.logo_url },
    { field: "address", label: "Set your address", value: business.address && business.city && business.postcode },
    { field: "category", label: "Set your category", value: business.category },
    { field: "opening_hours", label: "Set opening hours", value: business.opening_hours },
    { field: "tags", label: "Add tags for discoverability", value: business.tags && business.tags.length > 0 },
    { field: "location", label: "Set location coordinates", value: business.latitude && business.longitude },
    { field: "phone", label: "Add phone number", value: business.phone_number },
  ];

  const completed = checks.filter((check) => check.value).length;
  const total = checks.length;
  const percentage = Math.round((completed / total) * 100);
  const missing = checks.filter((check) => !check.value);

  if (percentage === 100) {
    return (
      <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/20 dark:to-green-900/20 border-green-200 dark:border-green-800">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
            <div className="flex-1">
              <p className="font-semibold text-green-900 dark:text-green-100">Profile Complete!</p>
              <p className="text-sm text-green-700 dark:text-green-300">Your business profile is fully set up.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/20 dark:to-amber-900/20 border-amber-200 dark:border-amber-800">
      <CardContent className="pt-6 space-y-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-8 w-8 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-4 mb-2">
              <p className="font-semibold text-amber-900 dark:text-amber-100">
                Profile {percentage}% Complete
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/business/settings")}
                className="flex-shrink-0"
              >
                Complete Profile
              </Button>
            </div>
            <Progress value={percentage} className="h-2 mb-3" />
            <div className="space-y-1">
              <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
                {missing.length} item{missing.length !== 1 ? 's' : ''} remaining:
              </p>
              {missing.slice(0, 3).map((check) => (
                <div key={check.field} className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                  <span>•</span>
                  <span>{check.label}</span>
                </div>
              ))}
              {missing.length > 3 && (
                <p className="text-xs text-amber-600 dark:text-amber-400 pl-4">
                  And {missing.length - 3} more...
                </p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
