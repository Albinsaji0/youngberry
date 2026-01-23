import { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { X, Search, Building2, Check } from 'lucide-react-native';
import { useBusinessSearch } from '@/hooks/useBusinessSearch';
import { useDebounce } from '@/hooks/useDebounce';
import { linkBusinessToLead } from '@/lib/outreach';
import { BusinessLite } from '@/types/crm';

interface LinkBusinessModalProps {
  visible: boolean;
  leadId: string;
  onClose: () => void;
  onLinked: () => void;
}

export function LinkBusinessModal({
  visible,
  leadId,
  onClose,
  onLinked,
}: LinkBusinessModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBusiness, setSelectedBusiness] = useState<BusinessLite | null>(null);
  const [saving, setSaving] = useState(false);

  const debouncedSearch = useDebounce(searchQuery, 300);
  const { businesses, loading, search, clear } = useBusinessSearch();

  useEffect(() => {
    if (debouncedSearch.length >= 2) {
      search(debouncedSearch);
    } else {
      clear();
    }
  }, [debouncedSearch]);

  const handleSave = async () => {
    if (!selectedBusiness) {
      Alert.alert('Error', 'Please select a business');
      return;
    }

    setSaving(true);
    try {
      await linkBusinessToLead(leadId, selectedBusiness.id);
      resetState();
      onLinked();
    } catch (err) {
      Alert.alert('Error', 'Failed to link business');
    } finally {
      setSaving(false);
    }
  };

  const resetState = () => {
    setSearchQuery('');
    setSelectedBusiness(null);
    clear();
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleSelectBusiness = (business: BusinessLite) => {
    setSelectedBusiness(business);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Link to Business</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
            <X color="#6b7280" size={24} />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Search color="#9ca3af" size={20} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search businesses by name..."
            placeholderTextColor="#9ca3af"
            autoCapitalize="none"
          />
          {loading && <ActivityIndicator size="small" color="#6366f1" />}
        </View>

        {selectedBusiness && (
          <View style={styles.selectedBanner}>
            <Building2 color="#059669" size={18} />
            <Text style={styles.selectedText}>{selectedBusiness.name}</Text>
            <TouchableOpacity onPress={() => setSelectedBusiness(null)}>
              <X color="#059669" size={18} />
            </TouchableOpacity>
          </View>
        )}

        <FlatList
          data={businesses}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const isSelected = selectedBusiness?.id === item.id;
            return (
              <TouchableOpacity
                style={[styles.businessRow, isSelected && styles.businessRowSelected]}
                onPress={() => handleSelectBusiness(item)}
              >
                <View style={styles.businessIcon}>
                  <Building2 color={isSelected ? '#6366f1' : '#6b7280'} size={20} />
                </View>
                <View style={styles.businessInfo}>
                  <Text style={styles.businessName}>{item.name}</Text>
                  <Text style={styles.businessMeta}>
                    {item.category} {item.postcode_area && `• ${item.postcode_area}`}
                  </Text>
                </View>
                {isSelected && <Check color="#6366f1" size={20} />}
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            searchQuery.length >= 2 && !loading ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No businesses found</Text>
              </View>
            ) : searchQuery.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>Search for a business to link</Text>
              </View>
            ) : null
          }
        />

        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.saveBtn, (!selectedBusiness || saving) && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={!selectedBusiness || saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveText}>Link Business</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  closeBtn: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    margin: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
  },
  selectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    backgroundColor: '#d1fae5',
    borderRadius: 10,
  },
  selectedText: {
    flex: 1,
    fontSize: 15,
    color: '#059669',
    fontWeight: '600',
  },
  list: {
    padding: 16,
    gap: 8,
  },
  businessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 8,
  },
  businessRowSelected: {
    backgroundColor: '#eef2ff',
    borderColor: '#6366f1',
  },
  businessIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  businessInfo: {
    flex: 1,
    gap: 2,
  },
  businessName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  businessMeta: {
    fontSize: 13,
    color: '#6b7280',
  },
  empty: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: '#9ca3af',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 16,
    color: '#4b5563',
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});
