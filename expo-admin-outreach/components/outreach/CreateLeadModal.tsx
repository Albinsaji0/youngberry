import { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { X } from 'lucide-react-native';
import { MerchantLeadInsert } from '@/types/crm';
import { createLead } from '@/lib/outreach';

interface CreateLeadModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: (leadId: string) => void;
}

const SOURCES = ['Cold Call', 'Referral', 'Walk-in', 'Email', 'Social Media', 'Event', 'Other'];

export function CreateLeadModal({ visible, onClose, onCreated }: CreateLeadModalProps) {
  const [formData, setFormData] = useState<MerchantLeadInsert>({
    name: '',
    category: '',
    postcode_area: '',
    phone: '',
    email: '',
    source: '',
  });
  const [saving, setSaving] = useState(false);

  const updateField = (field: keyof MerchantLeadInsert, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Business name is required');
      return;
    }

    setSaving(true);
    try {
      const lead = await createLead({
        ...formData,
        name: formData.name.trim(),
        category: formData.category?.trim() || null,
        postcode_area: formData.postcode_area?.trim().toUpperCase() || null,
        phone: formData.phone?.trim() || null,
        email: formData.email?.trim().toLowerCase() || null,
        source: formData.source || null,
      });
      resetForm();
      onCreated(lead.id);
    } catch (err) {
      Alert.alert('Error', 'Failed to create lead');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      postcode_area: '',
      phone: '',
      email: '',
      source: '',
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>New Lead</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
            <X color="#6b7280" size={24} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
          <View style={styles.field}>
            <Text style={styles.label}>Business Name *</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(v) => updateField('name', v)}
              placeholder="e.g. Joe's Coffee Shop"
              placeholderTextColor="#9ca3af"
              autoCapitalize="words"
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.label}>Category</Text>
              <TextInput
                style={styles.input}
                value={formData.category || ''}
                onChangeText={(v) => updateField('category', v)}
                placeholder="e.g. Coffee Shop"
                placeholderTextColor="#9ca3af"
              />
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.label}>Postcode Area</Text>
              <TextInput
                style={styles.input}
                value={formData.postcode_area || ''}
                onChangeText={(v) => updateField('postcode_area', v)}
                placeholder="e.g. EH1"
                placeholderTextColor="#9ca3af"
                autoCapitalize="characters"
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Phone</Text>
            <TextInput
              style={styles.input}
              value={formData.phone || ''}
              onChangeText={(v) => updateField('phone', v)}
              placeholder="e.g. 0131 123 4567"
              placeholderTextColor="#9ca3af"
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={formData.email || ''}
              onChangeText={(v) => updateField('email', v)}
              placeholder="e.g. contact@business.com"
              placeholderTextColor="#9ca3af"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Source</Text>
            <View style={styles.sourcesRow}>
              {SOURCES.map((source) => (
                <TouchableOpacity
                  key={source}
                  style={[
                    styles.sourceChip,
                    formData.source === source && styles.sourceChipActive,
                  ]}
                  onPress={() => updateField('source', formData.source === source ? '' : source)}
                >
                  <Text
                    style={[
                      styles.sourceChipText,
                      formData.source === source && styles.sourceChipTextActive,
                    ]}
                  >
                    {source}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveText}>Create Lead</Text>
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
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 16,
    gap: 16,
  },
  field: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#f9fafb',
  },
  sourcesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sourceChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  sourceChipActive: {
    backgroundColor: '#eef2ff',
    borderColor: '#6366f1',
  },
  sourceChipText: {
    fontSize: 13,
    color: '#4b5563',
  },
  sourceChipTextActive: {
    color: '#6366f1',
    fontWeight: '600',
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
    opacity: 0.7,
  },
  saveText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});
