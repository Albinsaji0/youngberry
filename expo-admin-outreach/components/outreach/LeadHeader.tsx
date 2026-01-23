import { View, Text, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { MerchantLead, LEAD_STAGES } from '@/types/crm';
import { Building2, Phone, Mail, Globe, Instagram, MapPin, Calendar, AlertTriangle } from 'lucide-react-native';
import { formatDistanceToNow } from 'date-fns';

interface LeadHeaderProps {
  lead: MerchantLead;
}

export function LeadHeader({ lead }: LeadHeaderProps) {
  const stageConfig = LEAD_STAGES.find(s => s.value === lead.stage);
  const isOverdue = lead.next_follow_up_at && new Date(lead.next_follow_up_at) < new Date();

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.iconContainer}>
          <Building2 color="#6366f1" size={28} />
        </View>
        <View style={styles.titleArea}>
          <Text style={styles.name}>{lead.name}</Text>
          {lead.contact_name && (
            <Text style={styles.contactName}>{lead.contact_name}</Text>
          )}
        </View>
      </View>

      <View style={styles.badges}>
        <View style={[styles.stageBadge, { backgroundColor: stageConfig?.color || '#6b7280' }]}>
          <Text style={styles.stageBadgeText}>{stageConfig?.label || lead.stage}</Text>
        </View>
        
        {lead.lead_score > 0 && (
          <View style={styles.scoreBadge}>
            <Text style={styles.scoreText}>Score: {lead.lead_score}</Text>
          </View>
        )}

        {isOverdue && (
          <View style={styles.overdueBadge}>
            <AlertTriangle color="#dc2626" size={12} />
            <Text style={styles.overdueText}>Overdue</Text>
          </View>
        )}
      </View>

      <View style={styles.metaRow}>
        {lead.category && (
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Category</Text>
            <Text style={styles.metaValue}>{lead.category}</Text>
          </View>
        )}
        {lead.postcode_area && (
          <View style={styles.metaItem}>
            <MapPin color="#9ca3af" size={14} />
            <Text style={styles.metaValue}>{lead.postcode_area}</Text>
          </View>
        )}
        {lead.source && (
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Source</Text>
            <Text style={styles.metaValue}>{lead.source}</Text>
          </View>
        )}
      </View>

      {lead.next_follow_up_at && (
        <View style={[styles.followUpBanner, isOverdue && styles.overdueBanner]}>
          <Calendar color={isOverdue ? '#dc2626' : '#f59e0b'} size={16} />
          <Text style={[styles.followUpText, isOverdue && styles.overdueFollowUpText]}>
            Follow-up {formatDistanceToNow(new Date(lead.next_follow_up_at), { addSuffix: true })}
          </Text>
        </View>
      )}

      {lead.last_contacted_at && (
        <Text style={styles.lastContacted}>
          Last contacted {formatDistanceToNow(new Date(lead.last_contacted_at), { addSuffix: true })}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#eef2ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleArea: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  contactName: {
    fontSize: 14,
    color: '#6b7280',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stageBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  stageBadgeText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  scoreBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  scoreText: {
    color: '#d97706',
    fontSize: 13,
    fontWeight: '600',
  },
  overdueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fee2e2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  overdueText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaLabel: {
    fontSize: 12,
    color: '#9ca3af',
  },
  metaValue: {
    fontSize: 13,
    color: '#374151',
  },
  followUpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fef9c3',
    padding: 10,
    borderRadius: 8,
  },
  overdueBanner: {
    backgroundColor: '#fee2e2',
  },
  followUpText: {
    fontSize: 14,
    color: '#a16207',
    fontWeight: '500',
  },
  overdueFollowUpText: {
    color: '#dc2626',
  },
  lastContacted: {
    fontSize: 12,
    color: '#9ca3af',
  },
});
