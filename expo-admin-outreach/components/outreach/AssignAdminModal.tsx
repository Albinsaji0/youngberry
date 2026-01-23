import { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { X, User } from 'lucide-react-native';
import { AdminUserLite } from '@/types/crm';
import { useAdminUsers } from '@/hooks/useAdminUsers';
import { assignLead } from '@/lib/outreach';

interface AssignAdminModalProps {
  visible: boolean;
  leadId: string;
  currentAdminId: string | null;
  onClose: () => void;
  onAssigned: () => void;
}

export function AssignAdminModal({
  visible,
  leadId,
  currentAdminId,
  onClose,
  onAssigned,
}: AssignAdminModalProps) {
  const { admins, loading } = useAdminUsers();
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(currentAdminId);

  const handleAssign = async (adminId: string | null) => {
    setSaving(true);
    try {
      await assignLead(leadId, adminId);
      onAssigned();
    } catch (err) {
      // Handle error silently
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" transparent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTitle}>
              <User color="#6366f1" size={20} />
              <Text style={styles.title}>Assign Admin</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X color="#6b7280" size={24} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            {loading ? (
              <View style={styles.loading}>
                <ActivityIndicator size="large" color="#6366f1" />
              </View>
            ) : (
              <>
                {/* Unassign option */}
                <TouchableOpacity
                  style={[styles.adminRow, !currentAdminId && styles.adminRowActive]}
                  onPress={() => handleAssign(null)}
                  disabled={saving}
                >
                  <View style={styles.adminAvatar}>
                    <User color="#9ca3af" size={20} />
                  </View>
                  <Text style={styles.adminName}>Unassigned</Text>
                  {!currentAdminId && <View style={styles.checkMark} />}
                </TouchableOpacity>

                {admins.map((admin) => (
                  <TouchableOpacity
                    key={admin.user_id}
                    style={[
                      styles.adminRow,
                      currentAdminId === admin.user_id && styles.adminRowActive,
                    ]}
                    onPress={() => handleAssign(admin.user_id)}
                    disabled={saving}
                  >
                    <View style={styles.adminAvatar}>
                      <User color="#6366f1" size={20} />
                    </View>
                    <View style={styles.adminInfo}>
                      <Text style={styles.adminName}>
                        {admin.username || 'Admin'}
                      </Text>
                      <Text style={styles.adminEmail}>{admin.email}</Text>
                    </View>
                    {currentAdminId === admin.user_id && <View style={styles.checkMark} />}
                  </TouchableOpacity>
                ))}
              </>
            )}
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
    maxHeight: '70%',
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
    gap: 8,
  },
  loading: {
    padding: 40,
    alignItems: 'center',
  },
  adminRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  adminRowActive: {
    backgroundColor: '#eef2ff',
    borderColor: '#6366f1',
  },
  adminAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  adminInfo: {
    flex: 1,
    gap: 2,
  },
  adminName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  adminEmail: {
    fontSize: 13,
    color: '#6b7280',
  },
  checkMark: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#6366f1',
  },
});
