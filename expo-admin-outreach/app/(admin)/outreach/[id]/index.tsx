import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { MerchantLead, MerchantLeadActivity } from '@/types/crm';
import { LeadHeader } from '@/components/outreach/LeadHeader';
import { LeadContactInfo } from '@/components/outreach/LeadContactInfo';
import { LeadActivityTimeline } from '@/components/outreach/LeadActivityTimeline';
import { LeadStageSelector } from '@/components/outreach/LeadStageSelector';
import { AddActivitySheet } from '@/components/outreach/AddActivitySheet';
import { ClipboardList, Plus } from 'lucide-react-native';

export default function LeadDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [lead, setLead] = useState<MerchantLead | null>(null);
  const [activities, setActivities] = useState<MerchantLeadActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddActivity, setShowAddActivity] = useState(false);

  const fetchLead = async () => {
    const { data, error } = await supabase
      .from('merchant_lead')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      Alert.alert('Error', 'Failed to load lead');
      router.back();
      return;
    }
    setLead(data);
  };

  const fetchActivities = async () => {
    const { data, error } = await supabase
      .from('merchant_lead_activity')
      .select('*')
      .eq('lead_id', id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setActivities(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (id) {
      fetchLead();
      fetchActivities();
    }
  }, [id]);

  const handleStageChange = async (newStage: string) => {
    if (!lead) return;

    const { error } = await supabase
      .from('merchant_lead')
      .update({ stage: newStage })
      .eq('id', lead.id);

    if (error) {
      Alert.alert('Error', 'Failed to update stage');
      return;
    }

    // Log activity
    await supabase.from('merchant_lead_activity').insert({
      lead_id: lead.id,
      activity_type: 'status_change',
      note: `Stage changed from ${lead.stage} to ${newStage}`,
      created_by: (await supabase.auth.getUser()).data.user?.id,
    });

    fetchLead();
    fetchActivities();
  };

  const handleActivityAdded = () => {
    setShowAddActivity(false);
    fetchActivities();
  };

  const navigateToOnboarding = () => {
    router.push(`/admin/outreach/${id}/onboarding`);
  };

  if (loading || !lead) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: lead.name,
          headerRight: () => (
            <TouchableOpacity onPress={() => setShowAddActivity(true)}>
              <Plus color="#6366f1" size={24} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <LeadHeader lead={lead} />

        <LeadStageSelector
          currentStage={lead.stage}
          onStageChange={handleStageChange}
        />

        <LeadContactInfo lead={lead} />

        {(lead.stage === 'accepted' || lead.stage === 'onboarded') && (
          <TouchableOpacity style={styles.onboardingButton} onPress={navigateToOnboarding}>
            <ClipboardList color="#6366f1" size={20} />
            <Text style={styles.onboardingButtonText}>View Onboarding Checklist</Text>
          </TouchableOpacity>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activity Timeline</Text>
          <LeadActivityTimeline activities={activities} />
        </View>
      </ScrollView>

      <AddActivitySheet
        visible={showAddActivity}
        leadId={lead.id}
        onClose={() => setShowAddActivity(false)}
        onActivityAdded={handleActivityAdded}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#6b7280', fontSize: 16 },
  section: { gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#374151' },
  onboardingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eef2ff',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#c7d2fe',
  },
  onboardingButtonText: {
    color: '#6366f1',
    fontWeight: '600',
    fontSize: 15,
  },
});
