import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, endOfDay } from 'date-fns';

interface MonthlySummaryData {
  startDate: Date;
  endDate: Date;
  totalRedemptions: number;
  uniqueStudents: number;
  dealsUsedCount: number;
  totalMerchantBill: number;
  totalMerchantDiscount: number;
  totalOriginalValue: number;
  effectiveDiscountRate: number | null;
  loyaltyCustomers: number | null;
  totalStamps: number | null;
  rewardsUnlocked: number | null;
}

interface UseBusinessMonthlySummaryResult {
  data: MonthlySummaryData | null;
  loading: boolean;
  error: string | null;
}

export function useBusinessMonthlySummary(businessId: string): UseBusinessMonthlySummaryResult {
  const [data, setData] = useState<MonthlySummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!businessId) {
      setLoading(false);
      setError('No business ID provided');
      return;
    }

    const fetchMonthlySummary = async () => {
      setLoading(true);
      setError(null);

      try {
        // Calculate date range for "this month"
        const now = new Date();
        const startDate = startOfMonth(now);
        const endDate = endOfDay(now);

        const startDateISO = startDate.toISOString();
        const endDateISO = endDate.toISOString();

        // Fetch redemptions for this business within date range
        const { data: redemptions, error: redemptionsError } = await supabase
          .from('redemption')
          .select('id, deal_id, student_user_id, merchant_bill_amount, merchant_discount_amount')
          .eq('business_id', businessId)
          .gte('redeemed_at', startDateISO)
          .lte('redeemed_at', endDateISO);

        if (redemptionsError) {
          console.error('Error fetching redemptions:', redemptionsError);
          throw new Error('Failed to fetch redemptions');
        }

        const redemptionsList = redemptions || [];

        // Calculate redemption metrics
        const totalRedemptions = redemptionsList.length;
        const uniqueStudents = new Set(redemptionsList.map(r => r.student_user_id)).size;
        const dealsUsedCount = new Set(redemptionsList.map(r => r.deal_id)).size;

        // Calculate merchant revenue & discount (only from non-null values)
        const totalMerchantBill = redemptionsList
          .filter(r => r.merchant_bill_amount !== null)
          .reduce((sum, r) => sum + Number(r.merchant_bill_amount), 0);

        const totalMerchantDiscount = redemptionsList
          .filter(r => r.merchant_discount_amount !== null)
          .reduce((sum, r) => sum + Number(r.merchant_discount_amount), 0);

        const totalOriginalValue = totalMerchantBill + totalMerchantDiscount;

        const effectiveDiscountRate = totalOriginalValue > 0
          ? totalMerchantDiscount / totalOriginalValue
          : null;

        // Fetch loyalty metrics from stamp_wallet table
        let loyaltyCustomers: number | null = null;
        let totalStamps: number | null = null;
        let rewardsUnlocked: number | null = null;

        const { data: stampWallets, error: stampError } = await supabase
          .from('stamp_wallet')
          .select('user_id, stamps_earned, rewards_claimed')
          .eq('business_id', businessId);

        if (stampError) {
          console.error('Error fetching stamp wallets:', stampError);
          // Don't throw - just log and continue with null loyalty metrics
        } else if (stampWallets) {
          loyaltyCustomers = new Set(
            stampWallets.filter(w => w.stamps_earned > 0).map(w => w.user_id)
          ).size;
          totalStamps = stampWallets.reduce((sum, w) => sum + (w.stamps_earned || 0), 0);
          rewardsUnlocked = stampWallets.reduce((sum, w) => sum + (w.rewards_claimed || 0), 0);
        }

        setData({
          startDate,
          endDate,
          totalRedemptions,
          uniqueStudents,
          dealsUsedCount,
          totalMerchantBill,
          totalMerchantDiscount,
          totalOriginalValue,
          effectiveDiscountRate,
          loyaltyCustomers,
          totalStamps,
          rewardsUnlocked,
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
        console.error('useBusinessMonthlySummary error:', err);
        setError(errorMessage);
        setData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMonthlySummary();
  }, [businessId]);

  return { data, loading, error };
}
