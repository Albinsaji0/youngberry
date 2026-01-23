import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useMerchantLead } from '@/hooks/useMerchantLead';
import { LeadHeader } from '@/components/outreach/LeadHeader';
import { LeadContactInfo } from '@/components/outreach/LeadContactInfo';
import { LeadActivityTimeline } from '@/components/outreach/LeadActivityTimeline';
import { LeadStageSelector } from '@/components/outreach/LeadStageSelector';
import { AddActivitySheet } from '@/components/outreach/AddActivitySheet';
import { FollowUpModal } from '@/components/outreach/FollowUpModal';
import { RejectLeadModal } from '@/components/outreach/RejectLeadModal';
import { LinkBusinessModal } from '@/components/outreach/LinkBusinessModal';
import { AssignAdminModal } from '@/components/outreach/AssignAdminModal';
import { changeLeadStage } from '@/lib/outreach';
import { ClipboardList, Plus, Calendar, Link2, User } from 'lucide-react-native';
import { LeadStage } from '@/types/crm';

export default function LeadDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { lead, activities, loading, error, refetch } = useMerchantLead(id);

  const [showAddActivity, setShowAddActivity] = useState(false);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [showLinkBusiness, setShowLinkBusiness] = useState(false);
  const [showAssignAdmin, setShowAssignAdmin] = useState(false);

  const handleStageChange = async (newStage: LeadStage) => {
    if (!lead || !id) return;
    if (newStage === 'rejected') {
      setShowReject(true);
      return;
    }
    try {
      await changeLeadStage(id, newStage);
      refetch();
    } catch (err) {
      Alert.alert('Error', 'Failed to update stage');
    }
  };

  if (loading || !lead) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#6366f1" /></View>;
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Failed to load lead</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={refetch}><Text style={styles.retryText}>Retry</Text></TouchableOpacity>
      </View>
    );
  }

  const canLink = !lead.linked_business_id && ['accepted', 'onboarded'].includes(lead.stage);

  return (
    <>
      <Stack.Screen options={{ title: lead.name, headerRight: () => (
        <TouchableOpacity onPress={() => setShowAddActivity(true)}><Plus color="#6366f1" size={24} /></TouchableOpacity>
      )}} />

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <LeadHeader lead={lead} />
        <LeadStageSelector currentStage={lead.stage} onStageChange={handleStageChange} onReject={() => setShowReject(true)} />
        <LeadContactInfo lead={lead} />

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setShowFollowUp(true)}>
            <Calendar color="#6366f1" size={18} /><Text style={styles.actionText}>Follow-up</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setShowAssignAdmin(true)}>
            <User color="#6366f1" size={18} /><Text style={styles.actionText}>Assign</Text>
          </TouchableOpacity>
          {canLink && (
            <TouchableOpacity style={styles.actionBtn} onPress={() => setShowLinkBusiness(true)}>
              <Link2 color="#6366f1" size={18} /><Text style={styles.actionText}>Link</Text>
            </TouchableOpacity>
          )}
        </View>

        {['accepted', 'onboarded'].includes(lead.stage) && (
          <TouchableOpacity style={styles.onboardingBtn} onPress={() => router.push(`/(admin)/outreach/${id}/onboarding`)}>
            <ClipboardList color="#6366f1" size={20} /><Text style={styles.onboardingText}>View Onboarding Checklist</Text>
          </TouchableOpacity>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activity Timeline</Text>
          <LeadActivityTimeline activities={activities} />
        </View>
      </ScrollView>

      {id && <AddActivitySheet visible={showAddActivity} leadId={id} onClose={() => setShowAddActivity(false)} onActivityAdded={() => { setShowAddActivity(false); refetch(); }} />}
      {id && <FollowUpModal visible={showFollowUp} leadId={id} onClose={() => setShowFollowUp(false)} onSet={() => { setShowFollowUp(false); refetch(); }} />}
      {id && <RejectLeadModal visible={showReject} leadId={id} leadName={lead.name} onClose={() => setShowReject(false)} onRejected={() => { setShowReject(false); refetch(); }} />}
      {id && <LinkBusinessModal visible={showLinkBusiness} leadId={id} onClose={() => setShowLinkBusiness(false)} onLinked={() => { setShowLinkBusiness(false); refetch(); }} />}
      {id && <AssignAdminModal visible={showAssignAdmin} leadId={id} currentAdminId={lead.assigned_admin_id} onClose={() => setShowAssignAdmin(false)} onAssigned={() => { setShowAssignAdmin(false); refetch(); }} />}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: '#dc2626', fontSize: 16, marginBottom: 12 },
  retryBtn: { backgroundColor: '#6366f1', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: '600' },
  section: { gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#374151' },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#eef2ff', padding: 12, borderRadius: 10 },
  actionText: { color: '#6366f1', fontWeight: '600', fontSize: 14 },
  onboardingBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#eef2ff', padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#c7d2fe' },
  onboardingText: { color: '#6366f1', fontWeight: '600', fontSize: 15 },
});
