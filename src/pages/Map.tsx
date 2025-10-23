import { MapPin, Store } from "lucide-react";
import { Card } from "@/components/ui/card";

const Map = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="relative h-[calc(100vh-4rem)]">
        {/* Map placeholder - can be replaced with actual map integration */}
        <div className="absolute inset-0 bg-muted flex items-center justify-center">
          <div className="text-center">
            <MapPin className="w-16 h-16 mx-auto mb-4 text-primary" />
            <h2 className="text-2xl font-bold mb-2">Interactive Map</h2>
            <p className="text-muted-foreground">
              Discover deals near you on campus and beyond
            </p>
          </div>
        </div>

        {/* Sample merchant pins */}
        <div className="absolute top-1/4 left-1/3 animate-bounce">
          <div className="bg-primary text-primary-foreground p-2 rounded-full shadow-boost">
            <Store className="w-6 h-6" />
          </div>
        </div>

        {/* Bottom sheet preview */}
        <Card className="absolute bottom-4 left-4 right-4 p-4 shadow-lg">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
              <Store className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold mb-1">TechZone</h3>
              <p className="text-primary font-bold">30% OFF</p>
              <p className="text-sm text-muted-foreground">0.3 miles away</p>
            </div>
            <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors">
              View Deal
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Map;
