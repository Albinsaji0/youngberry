import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import MerchantCard from "./MerchantCard";
import { Zap } from "lucide-react";

const boostJetMerchants = [
  {
    id: 1,
    name: "TechZone",
    offer: "30% OFF",
    logo: "/placeholder.svg",
    daysLeft: 5,
    isBoosted: true,
    inStore: true,
  },
  {
    id: 2,
    name: "FreshBites Cafe",
    offer: "Buy 1 Get 1 Free",
    logo: "/placeholder.svg",
    daysLeft: 12,
    isBoosted: true,
    inStore: true,
  },
  {
    id: 3,
    name: "StyleHub",
    offer: "25% OFF",
    logo: "/placeholder.svg",
    daysLeft: 8,
    isBoosted: true,
  },
  {
    id: 4,
    name: "BookNest",
    offer: "20% OFF",
    logo: "/placeholder.svg",
    daysLeft: 15,
    isBoosted: true,
    inStore: true,
  },
];

const BoostJetSection = () => {
  return (
    <div className="py-6 px-4">
      <div className="flex items-center gap-2 mb-4">
        <div className="bg-boost/20 p-2 rounded-lg">
          <Zap className="w-5 h-5 fill-boost text-boost" />
        </div>
        <h2 className="text-2xl font-bold">BoostJet Merchants</h2>
      </div>
      <p className="text-muted-foreground mb-4">
        Premium deals from top merchants near you
      </p>
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-4">
          {boostJetMerchants.map((merchant) => (
            <MerchantCard key={merchant.id} {...merchant} isLarge />
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
};

export default BoostJetSection;
