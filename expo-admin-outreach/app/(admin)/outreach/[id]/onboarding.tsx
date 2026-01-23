import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { MerchantOnboardingTask } from '@/types/crm';
import { CheckCircle2, Circle, MessageSquare } from 'lucide-react-native';

export default function OnboardingChecklistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [tasks, setTasks] = useState<MerchantOnboardingTask[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = async () => {
    const { data, error } = await supabase
      .from('merchant_onboarding_task')
      .select('*')
      .eq('lead_id', id)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setTasks(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (id) {
      fetchTasks();
    }
  }, [id]);

  const toggleTask = async (task: MerchantOnboardingTask) => {
    const user = (await supabase.auth.getUser()).data.user;
    const isCompleting = !task.is_completed;

    const { error } = await supabase
      .from('merchant_onboarding_task')
      .update({
        is_completed: isCompleting,
        completed_at: isCompleting ? new Date().toISOString() : null,
        completed_by: isCompleting ? user?.id : null,
      })
      .eq('id', task.id);

    if (error) {
      Alert.alert('Error', 'Failed to update task');
      return;
    }

    fetchTasks();
  };

  const completedCount = tasks.filter((t) => t.is_completed).length;
  const progress = tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0;

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>Loading checklist...</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Onboarding Checklist' }} />

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Progress Header */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Progress</Text>
            <Text style={styles.progressCount}>
              {completedCount} / {tasks.length} completed
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
          </View>
        </View>

        {/* Task List */}
        <View style={styles.taskList}>
          {tasks.map((task) => (
            <TouchableOpacity
              key={task.id}
              style={[styles.taskItem, task.is_completed && styles.taskItemCompleted]}
              onPress={() => toggleTask(task)}
            >
              <View style={styles.taskCheckbox}>
                {task.is_completed ? (
                  <CheckCircle2 color="#22c55e" size={24} />
                ) : (
                  <Circle color="#d1d5db" size={24} />
                )}
              </View>
              <View style={styles.taskContent}>
                <Text
                  style={[styles.taskLabel, task.is_completed && styles.taskLabelCompleted]}
                >
                  {task.label}
                </Text>
                {task.completed_at && (
                  <Text style={styles.taskCompletedAt}>
                    Completed {new Date(task.completed_at).toLocaleDateString()}
                  </Text>
                )}
              </View>
              {task.note && (
                <MessageSquare color="#9ca3af" size={16} />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {tasks.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No onboarding tasks found</Text>
            <Text style={styles.emptySubtext}>
              Tasks are created when a lead is marked as "Accepted"
            </Text>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#6b7280', fontSize: 16 },
  progressCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: { fontSize: 16, fontWeight: '600', color: '#111827' },
  progressCount: { fontSize: 14, color: '#6b7280' },
  progressBarBg: {
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#22c55e',
    borderRadius: 4,
  },
  taskList: { gap: 8 },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  taskItemCompleted: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  taskCheckbox: {},
  taskContent: { flex: 1, gap: 2 },
  taskLabel: { fontSize: 15, fontWeight: '500', color: '#111827' },
  taskLabelCompleted: { color: '#16a34a', textDecorationLine: 'line-through' },
  taskCompletedAt: { fontSize: 12, color: '#9ca3af' },
  empty: { padding: 40, alignItems: 'center', gap: 4 },
  emptyText: { color: '#9ca3af', fontSize: 16 },
  emptySubtext: { color: '#d1d5db', fontSize: 14, textAlign: 'center' },
});
