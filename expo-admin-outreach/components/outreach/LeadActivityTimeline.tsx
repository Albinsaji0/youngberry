import { View, Text, StyleSheet } from 'react-native';
import { MerchantLeadActivity, ACTIVITY_TYPES } from '@/types/crm';
import { formatDistanceToNow, format } from 'date-fns';

interface LeadActivityTimelineProps {
  activities: MerchantLeadActivity[];
}

export function LeadActivityTimeline({ activities }: LeadActivityTimelineProps) {
  if (activities.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No activities yet</Text>
        <Text style={styles.emptySubtext}>Add notes, calls, or other activities to track progress</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {activities.map((activity, index) => {
        const activityType = ACTIVITY_TYPES.find(t => t.value === activity.activity_type);
        const isLast = index === activities.length - 1;

        return (
          <View key={activity.id} style={styles.activityRow}>
            <View style={styles.timeline}>
              <View style={styles.iconCircle}>
                <Text style={styles.icon}>{activityType?.icon || '📋'}</Text>
              </View>
              {!isLast && <View style={styles.line} />}
            </View>
            <View style={styles.content}>
              <View style={styles.header}>
                <Text style={styles.type}>{activityType?.label || activity.activity_type}</Text>
                <Text style={styles.time}>
                  {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                </Text>
              </View>
              {activity.note && (
                <Text style={styles.note}>{activity.note}</Text>
              )}
              <Text style={styles.date}>
                {format(new Date(activity.created_at), 'MMM d, yyyy h:mm a')}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 0,
  },
  empty: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    gap: 4,
  },
  emptyText: {
    fontSize: 15,
    color: '#6b7280',
    fontWeight: '500',
  },
  emptySubtext: {
    fontSize: 13,
    color: '#9ca3af',
    textAlign: 'center',
  },
  activityRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeline: {
    alignItems: 'center',
    width: 32,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 14,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 4,
    minHeight: 20,
  },
  content: {
    flex: 1,
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  type: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  time: {
    fontSize: 12,
    color: '#9ca3af',
  },
  note: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
    marginBottom: 4,
  },
  date: {
    fontSize: 11,
    color: '#9ca3af',
  },
});
