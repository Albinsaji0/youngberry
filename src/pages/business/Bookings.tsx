import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "lucide-react";

export default function BusinessBookings() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Bookings</h1>
        <p className="text-muted-foreground">View and manage student appointments</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Booking Management
          </CardTitle>
          <CardDescription>
            Track upcoming appointments and manage your schedule
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Calendar className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium">Bookings feature coming soon</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              You'll be able to see upcoming appointments, manage your schedule, confirm or reschedule bookings, and set your availability.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
