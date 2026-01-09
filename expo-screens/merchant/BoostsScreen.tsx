import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Zap, Plus, ArrowUpCircle, ArrowDownCircle, Clock } from "lucide-react-native";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness } from "@/hooks/useBusiness";
import { format } from "date-fns";

interface BoostTransaction {
  id: string;
  type: string;
  credits: number;
  amount_paid: number | null;
  currency: string | null;
  created_at: string;
  related_deal_id: string | null;
  deal?: { title: string } | null;
}

export function BoostsScreen() {
  const { business, loading: businessLoading, refresh: refreshBusiness } = useBusiness();
  const [transactions, setTransactions] = useState<BoostTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTransactions = useCallback(async () => {
    if (!business?.id) return;

    try {
      const { data, error } = await supabase
        .from("boost_transaction")
        .select(`
          id,
          type,
          credits,
          amount_paid,
          currency,
          created_at,
          related_deal_id,
          deal:related_deal_id (title)
        `)
        .eq("business_id", business.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      setTransactions(data ?? []);
    } catch (err) {
      console.error("Error fetching transactions:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [business?.id]);

  useEffect(() => {
    if (business?.id) {
      fetchTransactions();
    }
  }, [business?.id, fetchTransactions]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refreshBusiness();
    fetchTransactions();
  }, [fetchTransactions, refreshBusiness]);

  const handleBuyCredits = () => {
    Alert.alert(
      "Buy Boost Credits",
      "This feature will be available soon! You'll be able to purchase boost credits to promote your deals.",
      [{ text: "OK" }]
    );
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "purchase":
        return <ArrowUpCircle size={20} color="#22c55e" />;
      case "spend":
        return <ArrowDownCircle size={20} color="#ef4444" />;
      default:
        return <Clock size={20} color="#8b5cf6" />;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case "purchase":
        return "text-green-500";
      case "spend":
        return "text-red-500";
      default:
        return "text-primary";
    }
  };

  const renderTransaction = ({ item }: { item: BoostTransaction }) => (
    <View className="flex-row items-center p-4 border-b border-border">
      <View className="mr-3">{getTransactionIcon(item.type)}</View>
      <View className="flex-1">
        <Text className="text-foreground font-medium capitalize">
          {item.type}
        </Text>
        {item.deal?.title && (
          <Text className="text-muted-foreground text-sm" numberOfLines={1}>
            {item.deal.title}
          </Text>
        )}
        <Text className="text-muted-foreground text-xs">
          {format(new Date(item.created_at), "MMM d, yyyy 'at' h:mm a")}
        </Text>
      </View>
      <View className="items-end">
        <Text className={`font-bold ${getTransactionColor(item.type)}`}>
          {item.type === "spend" ? "-" : "+"}
          {item.credits} credits
        </Text>
        {item.amount_paid && (
          <Text className="text-muted-foreground text-sm">
            £{item.amount_paid.toFixed(2)}
          </Text>
        )}
      </View>
    </View>
  );

  if (businessLoading || loading) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#8b5cf6" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <View className="px-4 py-3 border-b border-border">
        <Text className="text-2xl font-bold text-foreground">Boosts</Text>
        <Text className="text-muted-foreground text-sm">
          Manage your boost credits
        </Text>
      </View>

      {/* Credit Balance Card */}
      <View className="mx-4 mt-4 bg-primary rounded-2xl p-6">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-primary-foreground/80 text-sm">
              Available Credits
            </Text>
            <Text className="text-primary-foreground text-4xl font-bold">
              {business?.boost_credits ?? 0}
            </Text>
          </View>
          <View className="bg-primary-foreground/20 rounded-full p-3">
            <Zap size={32} color="#fff" />
          </View>
        </View>
        
        <TouchableOpacity
          className="mt-4 bg-primary-foreground rounded-xl py-3 flex-row items-center justify-center"
          onPress={handleBuyCredits}
          activeOpacity={0.8}
        >
          <Plus size={20} color="#8b5cf6" />
          <Text className="text-primary font-semibold ml-2">Buy Credits</Text>
        </TouchableOpacity>
      </View>

      {/* Transaction History */}
      <View className="flex-1 mt-6">
        <Text className="px-4 text-lg font-semibold text-foreground mb-2">
          Transaction History
        </Text>

        {transactions.length === 0 ? (
          <View className="flex-1 items-center justify-center p-8">
            <Text className="text-muted-foreground text-center">
              No transactions yet. Purchase credits to boost your deals!
            </Text>
          </View>
        ) : (
          <FlatList
            data={transactions}
            renderItem={renderTransaction}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

export default BoostsScreen;
