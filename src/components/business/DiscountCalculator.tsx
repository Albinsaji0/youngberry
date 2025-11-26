import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, TrendingUp, TrendingDown } from "lucide-react";

export function DiscountCalculator() {
  const [normalPrice, setNormalPrice] = useState<number>(10);
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState<number>(20);
  const [expectedRedemptions, setExpectedRedemptions] = useState<number>(50);

  const calculateMetrics = () => {
    const revenue = normalPrice * expectedRedemptions;
    let discountPerItem = 0;
    
    if (discountType === 'percent') {
      discountPerItem = normalPrice * (discountValue / 100);
    } else {
      discountPerItem = discountValue;
    }
    
    const totalDiscount = discountPerItem * expectedRedemptions;
    const netRevenue = revenue - totalDiscount;
    const avgCustomerSaving = discountPerItem;
    
    return {
      revenue: revenue.toFixed(2),
      totalDiscount: totalDiscount.toFixed(2),
      netRevenue: netRevenue.toFixed(2),
      avgCustomerSaving: avgCustomerSaving.toFixed(2),
      discountPercent: ((totalDiscount / revenue) * 100).toFixed(1),
    };
  };

  const metrics = calculateMetrics();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          Discount Calculator
        </CardTitle>
        <CardDescription>
          Calculate the impact of your offer on revenue and customer savings
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="normal-price">Normal Price (£)</Label>
            <Input
              id="normal-price"
              type="number"
              min="0"
              step="0.01"
              value={normalPrice}
              onChange={(e) => setNormalPrice(parseFloat(e.target.value) || 0)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="discount-type">Discount Type</Label>
            <Select value={discountType} onValueChange={(v) => setDiscountType(v as 'percent' | 'fixed')}>
              <SelectTrigger id="discount-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percent">Percentage (%)</SelectItem>
                <SelectItem value="fixed">Fixed Amount (£)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="discount-value">
              Discount {discountType === 'percent' ? '(%)' : '(£)'}
            </Label>
            <Input
              id="discount-value"
              type="number"
              min="0"
              step={discountType === 'percent' ? '1' : '0.01'}
              value={discountValue}
              onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="redemptions">Expected Redemptions</Label>
            <Input
              id="redemptions"
              type="number"
              min="0"
              value={expectedRedemptions}
              onChange={(e) => setExpectedRedemptions(parseInt(e.target.value) || 0)}
            />
          </div>
        </div>

        {/* Results */}
        <div className="pt-4 border-t space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Gross Revenue</p>
              <p className="text-2xl font-bold text-primary">£{metrics.revenue}</p>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <TrendingDown className="h-3 w-3" />
                Total Discount Given
              </p>
              <p className="text-2xl font-bold text-orange-600">£{metrics.totalDiscount}</p>
              <p className="text-xs text-muted-foreground">{metrics.discountPercent}% of revenue</p>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                Net Revenue
              </p>
              <p className="text-2xl font-bold text-green-600">£{metrics.netRevenue}</p>
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-sm font-medium mb-1">Customer Benefit</p>
            <p className="text-lg font-semibold">
              Each customer saves £{metrics.avgCustomerSaving} on average
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}