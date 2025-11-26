import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "@/components/student/BottomNav";

export default function FAQPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl">How Youngberry Works</CardTitle>
            <p className="text-muted-foreground">Everything you need to know about using Youngberry</p>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="item-1">
                <AccordionTrigger>What is Youngberry?</AccordionTrigger>
                <AccordionContent>
                  Youngberry is a student discount platform that connects you with exclusive deals from local businesses. Browse, discover, and redeem offers on food, entertainment, shopping, and more – all verified for students.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-2">
                <AccordionTrigger>How do I find deals near me?</AccordionTrigger>
                <AccordionContent>
                  On the Home tab, enable location services or select your area manually. Deals are sorted by distance, and you can filter by category, search for specific businesses, or view only deals valid right now.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-3">
                <AccordionTrigger>How do I redeem a deal?</AccordionTrigger>
                <AccordionContent>
                  <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                    <li>Find a deal you like and tap to view details</li>
                    <li>Tap "Redeem Now" to generate your verification code</li>
                    <li>Show the code to the business staff</li>
                    <li>Enjoy your discount!</li>
                  </ol>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Make sure to redeem at the right time and check any restrictions (like valid days or times).
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-4">
                <AccordionTrigger>How does student verification work?</AccordionTrigger>
                <AccordionContent>
                  When you sign up with a verified student email (usually ending in .ac.uk), you're automatically verified. If you're having trouble, contact support and we'll help verify your student status manually.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-5">
                <AccordionTrigger>Can I use a deal more than once?</AccordionTrigger>
                <AccordionContent>
                  It depends on the deal! Some deals can be used multiple times, while others are one-time only. Check the deal details for "redemption limits" and any cooldown periods between uses.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-6">
                <AccordionTrigger>What if a business doesn't accept my code?</AccordionTrigger>
                <AccordionContent>
                  If a business has trouble verifying your code or refuses to honor a deal, please report it immediately through the app. Tap the "Report Issue" button on the deal page, and we'll investigate.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-7">
                <AccordionTrigger>How do I save my favourite deals?</AccordionTrigger>
                <AccordionContent>
                  Tap the heart icon on any deal card or detail page to add it to your favourites. Access all your saved deals from the Favourites page for quick reference.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-8">
                <AccordionTrigger>Are deals available all the time?</AccordionTrigger>
                <AccordionContent>
                  No, deals may have specific times, days, or date ranges when they're valid. Some deals are only available during lunch hours, weekends, or certain months. Always check the deal details before heading to the business.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-9">
                <AccordionTrigger>Is Youngberry free for students?</AccordionTrigger>
                <AccordionContent>
                  Yes! Youngberry is completely free for students. There are no subscription fees or hidden costs. Just sign up, verify your student status, and start saving.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-10">
                <AccordionTrigger>Can I suggest a business to join Youngberry?</AccordionTrigger>
                <AccordionContent>
                  Absolutely! If there's a local business you'd love to see on Youngberry, let us know through the Contact Support form in Settings. We're always looking to add new partners.
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <div className="mt-8 p-6 bg-muted rounded-lg text-center">
              <p className="text-sm text-muted-foreground">
                Still have questions? Contact our support team through Settings → Help & Support → Contact Support
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
}
