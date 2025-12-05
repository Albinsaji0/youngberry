import { Card, CardContent } from "@/components/ui/card";
import { Tag } from "lucide-react";

export default function CustomerHome() {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center py-6">
          <h1 className="text-3xl font-bold text-primary mb-2">Welcome to Youngberry</h1>
          <p className="text-muted-foreground">Discover great deals near you</p>
        </div>

        <Card>
          <CardContent className="py-8 text-center">
            <Tag className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">
              More features coming soon. Check back later for exciting deals and offers!
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
