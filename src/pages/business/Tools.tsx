import { DiscountCalculator } from "@/components/business/DiscountCalculator";
import { DealTemplates } from "@/components/business/DealTemplates";

export default function BusinessTools() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Business Tools</h1>
        <p className="text-muted-foreground">Helpers and calculators to plan your deals</p>
      </div>

      <DiscountCalculator />
      <DealTemplates />
    </div>
  );
}