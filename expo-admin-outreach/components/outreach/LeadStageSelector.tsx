import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { LeadStage, LEAD_STAGES } from '@/types/crm';
import { Check } from 'lucide-react-native';

interface LeadStageSelectorProps {
  currentStage: LeadStage;
  onStageChange: (stage: LeadStage) => Promise<void>;
  onReject?: () => void;
  disabled?: boolean;
}

export function LeadStageSelector({
  currentStage,
  onStageChange,
  onReject,
  disabled = false,
}: LeadStageSelectorProps) {
  const handleStagePress = (stage: LeadStage) => {
    if (stage === currentStage) return;
    
    if (stage === 'rejected') {
      if (onReject) {
        onReject();
      } else {
        Alert.alert(
          'Reject Lead',
          'Are you sure you want to reject this lead?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Reject', style: 'destructive', onPress: () => onStageChange(stage) },
          ]
        );
      }
      return;
    }

    Alert.alert(
      'Change Stage',
      `Move this lead to "${LEAD_STAGES.find(s => s.value === stage)?.label}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: () => onStageChange(stage) },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Stage</Text>
      <View style={styles.stagesRow}>
        {LEAD_STAGES.map((stage) => {
          const isActive = currentStage === stage.value;
          return (
            <TouchableOpacity
              key={stage.value}
              style={[
                styles.stageButton,
                isActive && { backgroundColor: stage.color },
                disabled && styles.disabled,
              ]}
              onPress={() => handleStagePress(stage.value)}
              disabled={disabled}
            >
              {isActive && <Check color="#fff" size={14} />}
              <Text
                style={[
                  styles.stageText,
                  isActive && styles.stageTextActive,
                ]}
              >
                {stage.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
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
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  stagesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  stageText: {
    fontSize: 13,
    color: '#4b5563',
    fontWeight: '500',
  },
  stageTextActive: {
    color: '#fff',
  },
  disabled: {
    opacity: 0.5,
  },
});
