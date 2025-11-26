import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Scissors } from "lucide-react";

export default function BusinessServices() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Services</h1>
        <p className="text-muted-foreground">Manage your salon/barber services</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scissors className="h-5 w-5" />
            Service Management
          </CardTitle>
          <CardDescription>
            Add and manage services available for student bookings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Scissors className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium">Services feature coming soon</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              You'll be able to create services, set durations and prices, manage availability, and offer special student rates.
            </p>
            <Button disabled>Add Service</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
