import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Lightbulb, Image, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface Business {
  logo_url: string | null;
}

interface Deal {
  id: string;
  view_count: number;
}

interface DashboardTipsProps {
  business: Business;
  deals: Deal[];
}

export function DashboardTips({ business, deals }: DashboardTipsProps) {
  const navigate = useNavigate();
  const tips = [];

  // No deals
  if (deals.length === 0) {
    tips.push({
      icon: Target,
      title: "Create your first deal",
      description: "You don't have any active deals yet. Create your first student offer to start bringing in Youngberry customers.",
      action: { label: "Create Deal", onClick: () => navigate("/business/deals/new") },
    });
  }

  // No logo
  if (!business.logo_url) {
    tips.push({
      icon: Image,
      title: "Add your logo",
      description: "Businesses with logos get 3x more visibility. Add yours now to stand out to students.",
      action: { label: "Add Logo", onClick: () => navigate("/business/settings") },
    });
  }

  if (tips.length === 0) return null;

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb className="h-5 w-5 text-amber-500" />
          <h3 className="font-semibold">Tips to grow your business</h3>
        </div>
        {tips.map((tip, index) => {
          const Icon = tip.icon;
          return (
            <Alert key={index}>
              <Icon className="h-4 w-4" />
              <AlertTitle>{tip.title}</AlertTitle>
              <AlertDescription className="mt-2">
                <p className="mb-3">{tip.description}</p>
                {tip.action && (
                  <Button size="sm" variant="outline" onClick={tip.action.onClick}>
                    {tip.action.label}
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          );
        })}
      </CardContent>
    </Card>
  );
}
