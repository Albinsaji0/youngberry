import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MerchantLead } from '@/types/crm';
import { Building2, Phone, Mail, Calendar, AlertCircle } from 'lucide-react-native';
import { formatDistanceToNow } from 'date-fns';

interface LeadCardProps {
  lead: MerchantLead;
  onPress: () => void;
  showFollowUp?: boolean;
  showOnboarding?: boolean;
  showRejectionReason?: boolean;
  showLinkedBusiness?: boolean;
}

export function LeadCard({
  lead,
  onPress,
  showFollowUp,
  showOnboarding,
  showRejectionReason,
  showLinkedBusiness,
}: LeadCardProps) {
  const isOverdue = lead.next_follow_up_at && new Date(lead.next_follow_up_at) < new Date();

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Building2 color="#6366f1" size={18} />
          <Text style={styles.name} numberOfLines={1}>{lead.name}</Text>
        </View>
        {lead.lead_score > 0 && (
          <View style={styles.scoreBadge}>
            <Text style={styles.scoreText}>{lead.lead_score}</Text>
          </View>
        )}
      </View>

      {lead.category && (
        <Text style={styles.category}>{lead.category}</Text>
      )}

      <View style={styles.contactRow}>
        {lead.phone && (
          <View style={styles.contactItem}>
            <Phone color="#9ca3af" size={14} />
            <Text style={styles.contactText}>{lead.phone}</Text>
          </View>
        )}
        {lead.email && (
          <View style={styles.contactItem}>
            <Mail color="#9ca3af" size={14} />
            <Text style={styles.contactText} numberOfLines={1}>{lead.email}</Text>
          </View>
        )}
      </View>

      {showFollowUp && lead.next_follow_up_at && (
        <View style={[styles.followUpBanner, isOverdue && styles.followUpOverdue]}>
          <Calendar color={isOverdue ? '#dc2626' : '#f59e0b'} size={14} />
          <Text style={[styles.followUpText, isOverdue && styles.followUpTextOverdue]}>
            Follow up {formatDistanceToNow(new Date(lead.next_follow_up_at), { addSuffix: true })}
          </Text>
        </View>
      )}

      {showRejectionReason && lead.rejection_reason && (
        <View style={styles.rejectionBanner}>
          <AlertCircle color="#dc2626" size={14} />
          <Text style={styles.rejectionText}>{lead.rejection_reason}</Text>
        </View>
      )}

      {showLinkedBusiness && lead.linked_business_id && (
        <View style={styles.linkedBanner}>
          <Text style={styles.linkedText}>✓ Linked to business</Text>
        </View>
      )}

      <Text style={styles.timestamp}>
        Added {formatDistanceToNow(new Date(lead.created_at), { addSuffix: true })}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  name: { fontSize: 16, fontWeight: '600', color: '#111827', flex: 1 },
  category: { fontSize: 13, color: '#6b7280', marginLeft: 26 },
  scoreBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  scoreText: { fontSize: 12, fontWeight: '600', color: '#d97706' },
  contactRow: { flexDirection: 'row', gap: 16, marginTop: 4 },
  contactItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  contactText: { fontSize: 13, color: '#6b7280' },
  followUpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fef9c3',
    padding: 8,
    borderRadius: 6,
    marginTop: 4,
  },
  followUpOverdue: { backgroundColor: '#fee2e2' },
  followUpText: { fontSize: 13, color: '#a16207' },
  followUpTextOverdue: { color: '#dc2626' },
  rejectionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fee2e2',
    padding: 8,
    borderRadius: 6,
    marginTop: 4,
  },
  rejectionText: { fontSize: 13, color: '#dc2626' },
  linkedBanner: {
    backgroundColor: '#d1fae5',
    padding: 8,
    borderRadius: 6,
    marginTop: 4,
  },
  linkedText: { fontSize: 13, color: '#059669', fontWeight: '500' },
  timestamp: { fontSize: 11, color: '#9ca3af', marginTop: 4 },
});
