import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UtensilsCrossed } from "lucide-react";

export default function BusinessMenu() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Menu</h1>
        <p className="text-muted-foreground">Manage your click & collect menu items</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5" />
            Menu Management
          </CardTitle>
          <CardDescription>
            Add and manage menu items for student click & collect orders
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <UtensilsCrossed className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium">Menu feature coming soon</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              You'll be able to create menu items, set prices, add descriptions, and manage availability for click & collect orders.
            </p>
            <Button disabled>Add Menu Item</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
