import { useState, useEffect } from 'react';
import { View, Text, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { MerchantLead } from '@/types/crm';
import { LeadCard } from '@/components/outreach/LeadCard';

export default function AcceptedTab() {
  const router = useRouter();
  const [leads, setLeads] = useState<MerchantLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeads = async () => {
    const { data, error } = await supabase
      .from('merchant_lead')
      .select('*')
      .eq('stage', 'accepted')
      .order('updated_at', { ascending: false });

    if (!error && data) {
      setLeads(data);
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchLeads();
  };

  const handleLeadPress = (id: string) => {
    router.push(`/admin/outreach/${id}`);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>Loading leads...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Accepted</Text>
        <Text style={styles.count}>{leads.length} leads</Text>
      </View>

      <FlatList
        data={leads}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <LeadCard 
            lead={item} 
            onPress={() => handleLeadPress(item.id)} 
            showOnboarding
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No accepted leads</Text>
            <Text style={styles.emptySubtext}>Leads that accept will appear here for onboarding</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#6b7280', fontSize: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  count: { fontSize: 14, color: '#6b7280' },
  list: { padding: 12, gap: 12 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#9ca3af', fontSize: 16 },
  emptySubtext: { color: '#d1d5db', fontSize: 14, marginTop: 4, textAlign: 'center' },
});
