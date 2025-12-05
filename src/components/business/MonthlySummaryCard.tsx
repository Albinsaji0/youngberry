import { format } from "date-fns";
import { useBusinessMonthlySummary } from "@/hooks/useBusinessMonthlySummary";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Users, Receipt, PiggyBank, Percent, Tag, Stamp, Gift } from "lucide-react";

interface MonthlySummaryCardProps {
  businessId: string;
}

export function MonthlySummaryCard({ businessId }: MonthlySummaryCardProps) {
  const { data, loading, error } = useBusinessMonthlySummary(businessId);

  if (loading) {
    return <MonthlySummarySkeleton />;
  }

  if (error) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <p className="text-sm">We couldn't load your metrics right now. Please refresh or try again later.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  const dateRange = `${format(data.startDate, "d MMM")} – ${format(data.endDate, "d MMM yyyy")}`;

  return (
    <div className="space-y-4">
      {/* Hero Card */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-background to-background">
        <CardHeader className="pb-2">
          <CardTitle className="text-xl">This month with Youngberry</CardTitle>
          <CardDescription>{dateRange}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Student visits */}
            <MetricBlock
              icon={<Receipt className="h-4 w-4" />}
              value={data.totalRedemptions.toString()}
              caption="Total redemptions"
            />

            {/* Unique students */}
            <MetricBlock
              icon={<Users className="h-4 w-4" />}
              value={data.uniqueStudents.toString()}
              caption="Students who used at least one deal"
            />

            {/* Revenue from Youngberry */}
            <MetricBlock
              icon={<PiggyBank className="h-4 w-4" />}
              value={data.totalMerchantBill > 0 ? `£${data.totalMerchantBill.toFixed(2)}` : "—"}
              caption={data.totalMerchantBill > 0 
                ? "Bill amounts you recorded" 
                : "Add bill totals on deal history pages to see this."
              }
            />

            {/* Discounts given */}
            <MetricBlock
              icon={<Percent className="h-4 w-4" />}
              value={data.totalMerchantDiscount > 0 ? `£${data.totalMerchantDiscount.toFixed(2)}` : "—"}
              caption="Total discount you gave to students"
            />
          </div>

          {/* Effective discount rate */}
          {data.effectiveDiscountRate !== null && data.effectiveDiscountRate > 0 && (
            <div className="mt-4 pt-4 border-t border-border/50">
              <p className="text-sm text-muted-foreground">
                Effective discount rate: <span className="font-semibold text-foreground">{(data.effectiveDiscountRate * 100).toFixed(1)}%</span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Secondary KPI Mini-Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Active deals used */}
        <MiniCard
          icon={<Tag className="h-4 w-4" />}
          value={data.dealsUsedCount.toString()}
          caption="Deals redeemed this month"
        />

        {/* Loyalty metrics - only show if available */}
        {data.loyaltyCustomers !== null && (
          <MiniCard
            icon={<Users className="h-4 w-4" />}
            value={data.loyaltyCustomers.toString()}
            caption="Loyalty customers"
          />
        )}

        {data.totalStamps !== null && (
          <MiniCard
            icon={<Stamp className="h-4 w-4" />}
            value={data.totalStamps.toString()}
            caption="Stamps issued"
          />
        )}

        {data.rewardsUnlocked !== null && (
          <MiniCard
            icon={<Gift className="h-4 w-4" />}
            value={data.rewardsUnlocked.toString()}
            caption="Rewards claimed"
          />
        )}
      </div>
    </div>
  );
}

function MetricBlock({ 
  icon, 
  value, 
  caption 
}: { 
  icon: React.ReactNode; 
  value: string; 
  caption: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
      </div>
      <p className="text-2xl font-bold tracking-tight">{value}</p>
      <p className="text-xs text-muted-foreground leading-tight">{caption}</p>
    </div>
  );
}

function MiniCard({ 
  icon, 
  value, 
  caption 
}: { 
  icon: React.ReactNode; 
  value: string; 
  caption: string;
}) {
  return (
    <Card className="bg-muted/30">
      <CardContent className="pt-4 pb-3 px-4">
        <div className="flex items-center gap-2 text-muted-foreground mb-1">
          {icon}
          <span className="text-lg font-semibold text-foreground">{value}</span>
        </div>
        <p className="text-xs text-muted-foreground">{caption}</p>
      </CardContent>
    </Card>
  );
}

function MonthlySummarySkeleton() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32 mt-1" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="bg-muted/30">
            <CardContent className="pt-4 pb-3 px-4">
              <Skeleton className="h-5 w-16 mb-1" />
              <Skeleton className="h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
