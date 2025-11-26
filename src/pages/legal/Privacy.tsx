import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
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
            <CardTitle className="text-3xl">Privacy Policy</CardTitle>
            <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none space-y-6">
            <section>
              <h2 className="text-2xl font-bold mb-4">Your Privacy Matters</h2>
              <p className="text-muted-foreground">
                At Youngberry, we take your privacy seriously. This policy explains how we collect, use, and protect your personal information when you use our student discount platform.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">1. Information We Collect</h2>
              <p className="text-muted-foreground">
                We collect information you provide when registering (email, student verification), location data (if you enable it), and usage data about how you interact with deals and businesses on our platform.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">2. How We Use Your Information</h2>
              <p className="text-muted-foreground">
                Your information helps us verify student status, show relevant deals near you, improve our services, and communicate important updates. We never sell your personal data to third parties.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">3. Location Data</h2>
              <p className="text-muted-foreground">
                If you enable location services, we use your location to show nearby deals. You can disable this at any time in your settings. Location data is not shared with businesses unless you redeem a deal.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">4. Data Security</h2>
              <p className="text-muted-foreground">
                We use industry-standard encryption and security measures to protect your data. However, no method of transmission over the internet is 100% secure, and we cannot guarantee absolute security.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">5. Sharing with Businesses</h2>
              <p className="text-muted-foreground">
                When you redeem a deal, we share necessary information (like your verification status) with the business. We do not share your email or other personal details unless required for the transaction.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">6. Your Rights</h2>
              <p className="text-muted-foreground">
                You have the right to access, correct, or delete your personal data. You can manage most of your information in your account settings or contact us for assistance.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">7. Cookies and Tracking</h2>
              <p className="text-muted-foreground">
                We use cookies and similar technologies to improve your experience and analyze usage patterns. You can control cookie settings in your browser.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">8. Changes to This Policy</h2>
              <p className="text-muted-foreground">
                We may update this privacy policy from time to time. We'll notify you of significant changes via email or through the app.
              </p>
            </section>

            <div className="bg-muted p-6 rounded-lg mt-8">
              <p className="text-sm text-center text-muted-foreground">
                Comprehensive privacy policy details will be provided here. This is a placeholder for the full legal documentation that will be reviewed and approved by legal counsel in compliance with GDPR and relevant data protection laws.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
