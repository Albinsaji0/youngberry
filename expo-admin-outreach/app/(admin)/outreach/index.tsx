import { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, TextInput, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Search, Filter, X } from 'lucide-react-native';
import { useMerchantLeads } from '@/hooks/useMerchantLeads';
import { useDebounce } from '@/hooks/useDebounce';
import { LeadCard } from '@/components/outreach/LeadCard';
import { CreateLeadModal } from '@/components/outreach/CreateLeadModal';
import { FiltersModal } from '@/components/outreach/FiltersModal';
import { FollowUpModal } from '@/components/outreach/FollowUpModal';
import { markContacted } from '@/lib/outreach';
import { LeadsFilter } from '@/types/crm';

export default function ToContactTab() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<LeadsFilter>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(searchQuery, 300);

  const { leads, loading, error, hasMore, loadMore, refetch, totalCount } = useMerchantLeads({
    stage: 'to_contact',
    search: debouncedSearch,
    ...filters,
  });

  const handleLeadPress = (id: string) => {
    router.push(`/(admin)/outreach/${id}`);
  };

  const handleLeadCreated = (leadId: string) => {
    setShowCreateModal(false);
    refetch();
    router.push(`/(admin)/outreach/${leadId}`);
  };

  const handleMarkContacted = async (leadId: string) => {
    try {
      await markContacted(leadId);
      refetch();
    } catch (err) {}
  };

  const handleSetFollowUp = (leadId: string) => {
    setSelectedLeadId(leadId);
    setShowFollowUpModal(true);
  };

  const activeFiltersCount = Object.values(filters).filter(Boolean).length;

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Failed to load leads</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={refetch}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Search color="#9ca3af" size={18} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search leads..."
            placeholderTextColor="#9ca3af"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X color="#9ca3af" size={18} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.filterBtn} onPress={() => setShowFiltersModal(true)}>
          <Filter color="#6366f1" size={20} />
          {activeFiltersCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <Text style={styles.title}>To Contact</Text>
        <Text style={styles.count}>{totalCount} leads</Text>
      </View>

      <FlatList
        data={leads}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <LeadCard lead={item} onPress={() => handleLeadPress(item.id)} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading && leads.length === 0} onRefresh={refetch} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}><ActivityIndicator size="large" color="#6366f1" /></View>
          ) : (
            <View style={styles.empty}><Text style={styles.emptyText}>No leads to contact</Text></View>
          )
        }
        ListFooterComponent={hasMore && leads.length > 0 ? <ActivityIndicator style={{ padding: 16 }} color="#6366f1" /> : null}
      />

      <TouchableOpacity style={styles.fab} onPress={() => setShowCreateModal(true)}>
        <Plus color="#fff" size={24} />
      </TouchableOpacity>

      <CreateLeadModal visible={showCreateModal} onClose={() => setShowCreateModal(false)} onCreated={handleLeadCreated} />
      <FiltersModal visible={showFiltersModal} onClose={() => setShowFiltersModal(false)} filters={filters} onApply={setFilters} />
      {selectedLeadId && (
        <FollowUpModal visible={showFollowUpModal} leadId={selectedLeadId} onClose={() => setShowFollowUpModal(false)} onSet={() => { setShowFollowUpModal(false); refetch(); }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  errorText: { color: '#dc2626', fontSize: 16, marginBottom: 12 },
  retryBtn: { backgroundColor: '#6366f1', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: '600' },
  searchRow: { flexDirection: 'row', gap: 10, padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f3f4f6', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  searchInput: { flex: 1, fontSize: 15, color: '#111827' },
  filterBtn: { padding: 12, backgroundColor: '#eef2ff', borderRadius: 10 },
  filterBadge: { position: 'absolute', top: 6, right: 6, backgroundColor: '#6366f1', width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  filterBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  count: { fontSize: 14, color: '#6b7280' },
  list: { padding: 12, gap: 12 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#9ca3af', fontSize: 16 },
  fab: { position: 'absolute', right: 20, bottom: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: '#6366f1', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
});
