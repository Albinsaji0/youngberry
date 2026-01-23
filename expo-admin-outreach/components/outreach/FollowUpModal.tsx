import { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { X, Calendar } from 'lucide-react-native';
import { setFollowUp } from '@/lib/outreach';
import { addDays, addWeeks, format } from 'date-fns';

interface FollowUpModalProps {
  visible: boolean;
  leadId: string;
  onClose: () => void;
  onSet: () => void;
}

const QUICK_OPTIONS = [
  { label: 'Tomorrow', days: 1 },
  { label: 'In 3 days', days: 3 },
  { label: 'Next week', days: 7 },
  { label: 'In 2 weeks', days: 14 },
  { label: 'Next month', days: 30 },
];

export function FollowUpModal({ visible, leadId, onClose, onSet }: FollowUpModalProps) {
  const [saving, setSaving] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const handleQuickSelect = (days: number) => {
    const date = addDays(new Date(), days);
    setSelectedDate(date);
  };

  const handleSave = async () => {
    if (!selectedDate) {
      Alert.alert('Error', 'Please select a follow-up date');
      return;
    }

    setSaving(true);
    try {
      await setFollowUp(leadId, selectedDate.toISOString());
      setSelectedDate(null);
      onSet();
    } catch (err) {
      Alert.alert('Error', 'Failed to set follow-up');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setSelectedDate(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" transparent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTitle}>
              <Calendar color="#6366f1" size={20} />
              <Text style={styles.title}>Set Follow-up</Text>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <X color="#6b7280" size={24} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={styles.label}>Quick Select</Text>
            <View style={styles.optionsGrid}>
              {QUICK_OPTIONS.map((option) => {
                const optionDate = addDays(new Date(), option.days);
                const isSelected = selectedDate && 
                  format(selectedDate, 'yyyy-MM-dd') === format(optionDate, 'yyyy-MM-dd');
                
                return (
                  <TouchableOpacity
                    key={option.days}
                    style={[styles.optionBtn, isSelected && styles.optionBtnActive]}
                    onPress={() => handleQuickSelect(option.days)}
                  >
                    <Text style={[styles.optionLabel, isSelected && styles.optionLabelActive]}>
                      {option.label}
                    </Text>
                    <Text style={[styles.optionDate, isSelected && styles.optionDateActive]}>
                      {format(optionDate, 'MMM d')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {selectedDate && (
              <View style={styles.selectedBanner}>
                <Text style={styles.selectedText}>
                  Selected: {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, (!selectedDate || saving) && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!selectedDate || saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.saveText}>Set Follow-up</Text>
              )}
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
    maxHeight: '80%',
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
  closeBtn: {
    padding: 4,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  optionBtnActive: {
    backgroundColor: '#eef2ff',
    borderColor: '#6366f1',
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  optionLabelActive: {
    color: '#6366f1',
  },
  optionDate: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  optionDateActive: {
    color: '#818cf8',
  },
  selectedBanner: {
    backgroundColor: '#eef2ff',
    padding: 12,
    borderRadius: 8,
  },
  selectedText: {
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '500',
    textAlign: 'center',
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
