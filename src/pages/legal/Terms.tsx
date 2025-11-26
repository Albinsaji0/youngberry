import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function TermsPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl">Terms & Conditions</CardTitle>
            <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none space-y-6">
            <section>
              <h2 className="text-2xl font-bold mb-4">Welcome to Youngberry</h2>
              <p className="text-muted-foreground">
                These Terms & Conditions govern your use of Youngberry's student discount platform. By accessing or using our services, you agree to be bound by these terms.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">1. Service Description</h2>
              <p className="text-muted-foreground">
                Youngberry connects students with exclusive deals and discounts from local businesses. We provide a platform for discovering and redeeming offers, but we are not responsible for the products or services provided by the businesses themselves.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">2. Student Verification</h2>
              <p className="text-muted-foreground">
                To access student deals, you must provide valid proof of student status. Youngberry reserves the right to verify your student status at any time and to suspend accounts that do not meet eligibility requirements.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">3. Deal Redemption</h2>
              <p className="text-muted-foreground">
                All deals are subject to availability and the terms set by individual businesses. Youngberry is not responsible for any disputes between students and businesses regarding deal redemption.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">4. Account Responsibilities</h2>
              <p className="text-muted-foreground">
                You are responsible for maintaining the confidentiality of your account credentials. Any activity under your account is your responsibility. Please notify us immediately of any unauthorized use.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">5. Prohibited Activities</h2>
              <p className="text-muted-foreground">
                You may not use Youngberry for any illegal purposes, to defraud businesses, or to share your account with non-students. Violations may result in account termination.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">6. Changes to Terms</h2>
              <p className="text-muted-foreground">
                Youngberry reserves the right to modify these terms at any time. Continued use of our services after changes constitutes acceptance of the new terms.
              </p>
            </section>

            <div className="bg-muted p-6 rounded-lg mt-8">
              <p className="text-sm text-center text-muted-foreground">
                Detailed legal terms and conditions will be provided here. This is a placeholder for the full legal documentation that will be reviewed and approved by legal counsel.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
