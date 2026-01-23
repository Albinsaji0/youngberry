import { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { X, Filter, ChevronDown, Check } from 'lucide-react-native';
import { AdminUserLite, LeadStage, LEAD_STAGES } from '@/types/crm';
import { useAdminUsers } from '@/hooks/useAdminUsers';
import { getDistinctPostcodeAreas, getDistinctCategories } from '@/lib/outreach';

interface FiltersModalProps {
  visible: boolean;
  onClose: () => void;
  filters: {
    postcode_area?: string;
    category?: string;
    assigned_admin_id?: string;
    overdueOnly?: boolean;
  };
  onApply: (filters: {
    postcode_area?: string;
    category?: string;
    assigned_admin_id?: string;
    overdueOnly?: boolean;
  }) => void;
}

export function FiltersModal({ visible, onClose, filters, onApply }: FiltersModalProps) {
  const [localFilters, setLocalFilters] = useState(filters);
  const [postcodeAreas, setPostcodeAreas] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const { admins } = useAdminUsers();

  useEffect(() => {
    if (visible) {
      setLocalFilters(filters);
      loadOptions();
    }
  }, [visible, filters]);

  const loadOptions = async () => {
    const [areas, cats] = await Promise.all([
      getDistinctPostcodeAreas(),
      getDistinctCategories(),
    ]);
    setPostcodeAreas(areas);
    setCategories(cats);
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const handleClear = () => {
    const cleared = {
      postcode_area: undefined,
      category: undefined,
      assigned_admin_id: undefined,
      overdueOnly: false,
    };
    setLocalFilters(cleared);
  };

  const toggleValue = (key: 'postcode_area' | 'category' | 'assigned_admin_id', value: string) => {
    setLocalFilters(prev => ({
      ...prev,
      [key]: prev[key] === value ? undefined : value,
    }));
  };

  const activeCount = [
    localFilters.postcode_area,
    localFilters.category,
    localFilters.assigned_admin_id,
    localFilters.overdueOnly,
  ].filter(Boolean).length;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" transparent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTitle}>
              <Filter color="#6366f1" size={20} />
              <Text style={styles.title}>Filters</Text>
              {activeCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{activeCount}</Text>
                </View>
              )}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X color="#6b7280" size={24} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
            {/* Overdue Toggle */}
            <TouchableOpacity
              style={[styles.toggleRow, localFilters.overdueOnly && styles.toggleRowActive]}
              onPress={() => setLocalFilters(prev => ({ ...prev, overdueOnly: !prev.overdueOnly }))}
            >
              <Text style={styles.toggleLabel}>Show overdue follow-ups only</Text>
              <View style={[styles.toggleCheck, localFilters.overdueOnly && styles.toggleCheckActive]}>
                {localFilters.overdueOnly && <Check color="#fff" size={14} />}
              </View>
            </TouchableOpacity>

            {/* Postcode Areas */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Postcode Area</Text>
              <View style={styles.chipsRow}>
                {postcodeAreas.map((area) => (
                  <TouchableOpacity
                    key={area}
                    style={[
                      styles.chip,
                      localFilters.postcode_area === area && styles.chipActive,
                    ]}
                    onPress={() => toggleValue('postcode_area', area)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        localFilters.postcode_area === area && styles.chipTextActive,
                      ]}
                    >
                      {area}
                    </Text>
                  </TouchableOpacity>
                ))}
                {postcodeAreas.length === 0 && (
                  <Text style={styles.noOptions}>No postcode areas</Text>
                )}
              </View>
            </View>

            {/* Categories */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Category</Text>
              <View style={styles.chipsRow}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.chip,
                      localFilters.category === cat && styles.chipActive,
                    ]}
                    onPress={() => toggleValue('category', cat)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        localFilters.category === cat && styles.chipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
                {categories.length === 0 && (
                  <Text style={styles.noOptions}>No categories</Text>
                )}
              </View>
            </View>

            {/* Assigned Admin */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Assigned Admin</Text>
              <View style={styles.chipsRow}>
                {admins.map((admin) => (
                  <TouchableOpacity
                    key={admin.user_id}
                    style={[
                      styles.chip,
                      localFilters.assigned_admin_id === admin.user_id && styles.chipActive,
                    ]}
                    onPress={() => toggleValue('assigned_admin_id', admin.user_id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        localFilters.assigned_admin_id === admin.user_id && styles.chipTextActive,
                      ]}
                    >
                      {admin.username || admin.email}
                    </Text>
                  </TouchableOpacity>
                ))}
                {admins.length === 0 && (
                  <Text style={styles.noOptions}>No admins</Text>
                )}
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
              <Text style={styles.clearText}>Clear All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
              <Text style={styles.applyText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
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
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  badge: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 16,
    gap: 20,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  toggleRowActive: {
    backgroundColor: '#eef2ff',
    borderColor: '#6366f1',
  },
  toggleLabel: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '500',
  },
  toggleCheck: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleCheckActive: {
    backgroundColor: '#6366f1',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  chipActive: {
    backgroundColor: '#eef2ff',
    borderColor: '#6366f1',
  },
  chipText: {
    fontSize: 13,
    color: '#4b5563',
  },
  chipTextActive: {
    color: '#6366f1',
    fontWeight: '600',
  },
  noOptions: {
    fontSize: 13,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  clearBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  clearText: {
    fontSize: 16,
    color: '#4b5563',
    fontWeight: '600',
  },
  applyBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#6366f1',
    alignItems: 'center',
  },
  applyText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});
