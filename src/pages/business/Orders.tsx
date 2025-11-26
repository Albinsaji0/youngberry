import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingBag } from "lucide-react";

export default function BusinessOrders() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Orders</h1>
        <p className="text-muted-foreground">View and manage student click & collect orders</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            Order Management
          </CardTitle>
          <CardDescription>
            Track incoming orders and update their status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <ShoppingBag className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium">Orders feature coming soon</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              You'll be able to see incoming orders, manage preparation status, and notify students when their order is ready for collection.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
