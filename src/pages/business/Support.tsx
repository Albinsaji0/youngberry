import { SupportForm } from "@/components/business/SupportForm";
import { SupportRequestsList } from "@/components/business/SupportRequestsList";
import { AnnouncementsList } from "@/components/business/AnnouncementsList";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mail, MessageSquare, FileText } from "lucide-react";
import { useOutletContext } from "react-router-dom";

interface Business {
  id: string;
  name: string;
}

export default function BusinessSupport() {
  const { business } = useOutletContext<{ business: Business }>();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Support & Help</h1>
        <p className="text-muted-foreground">Get help and stay updated with Youngberry</p>
      </div>

      {/* Support Form */}
      <SupportForm />

      {/* Support Requests List */}
      {business && <SupportRequestsList businessId={business.id} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Links */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Links</CardTitle>
            <CardDescription>Common resources and guides</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <a
              href="https://docs.youngberry.app"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted transition-colors"
            >
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium">Documentation</p>
                <p className="text-sm text-muted-foreground">Learn how to use Youngberry</p>
              </div>
            </a>

            <a
              href="mailto:support@youngberry.app"
              className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted transition-colors"
            >
              <Mail className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium">Email Support</p>
                <p className="text-sm text-muted-foreground">support@youngberry.app</p>
              </div>
            </a>

            <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/50">
              <MessageSquare className="h-5 w-5 text-muted-foreground" />
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-medium">Live Chat</p>
                  <Badge variant="secondary">Coming Soon</Badge>
                </div>
                <p className="text-sm text-muted-foreground">Real-time support chat</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Subscription Info */}
        <Card>
          <CardHeader>
            <CardTitle>Your Subscription</CardTitle>
            <CardDescription>Manage your billing and plan</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Current Plan</span>
                <Badge>Youngberry Local</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Monthly Cost</span>
                <span className="font-semibold">£15</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant="default">Active</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Next Billing</span>
                <span className="text-sm">1st of next month</span>
              </div>
            </div>

            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-3">
                Manage your billing and payment methods
              </p>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 rounded border bg-muted/30 text-sm text-muted-foreground">
                  <Badge variant="outline">Coming Soon</Badge>
                  Stripe Billing Portal
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Announcements */}
      <AnnouncementsList />
    </div>
  );
}