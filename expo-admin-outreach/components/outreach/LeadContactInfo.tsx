import { View, Text, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { MerchantLead } from '@/types/crm';
import { Phone, Mail, Globe, Instagram, Copy, ExternalLink } from 'lucide-react-native';

interface LeadContactInfoProps {
  lead: MerchantLead;
}

export function LeadContactInfo({ lead }: LeadContactInfoProps) {
  const copyToClipboard = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('Copied', `${label} copied to clipboard`);
  };

  const openUrl = (url: string) => {
    const fullUrl = url.startsWith('http') ? url : `https://${url}`;
    Linking.openURL(fullUrl).catch(() => {
      Alert.alert('Error', 'Could not open URL');
    });
  };

  const openPhone = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Error', 'Could not open phone dialer');
    });
  };

  const openEmail = (email: string) => {
    Linking.openURL(`mailto:${email}`).catch(() => {
      Alert.alert('Error', 'Could not open email client');
    });
  };

  const openInstagram = (handle: string) => {
    const username = handle.replace('@', '');
    Linking.openURL(`https://instagram.com/${username}`).catch(() => {
      Alert.alert('Error', 'Could not open Instagram');
    });
  };

  const hasContact = lead.phone || lead.email || lead.website || lead.instagram;

  if (!hasContact) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Contact Info</Text>
        <Text style={styles.noContact}>No contact information available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Contact Info</Text>
      
      {lead.phone && (
        <View style={styles.contactRow}>
          <TouchableOpacity style={styles.contactMain} onPress={() => openPhone(lead.phone!)}>
            <Phone color="#6366f1" size={18} />
            <Text style={styles.contactText}>{lead.phone}</Text>
            <ExternalLink color="#9ca3af" size={14} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.copyBtn} onPress={() => copyToClipboard(lead.phone!, 'Phone')}>
            <Copy color="#6b7280" size={16} />
          </TouchableOpacity>
        </View>
      )}

      {lead.email && (
        <View style={styles.contactRow}>
          <TouchableOpacity style={styles.contactMain} onPress={() => openEmail(lead.email!)}>
            <Mail color="#6366f1" size={18} />
            <Text style={styles.contactText} numberOfLines={1}>{lead.email}</Text>
            <ExternalLink color="#9ca3af" size={14} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.copyBtn} onPress={() => copyToClipboard(lead.email!, 'Email')}>
            <Copy color="#6b7280" size={16} />
          </TouchableOpacity>
        </View>
      )}

      {lead.website && (
        <View style={styles.contactRow}>
          <TouchableOpacity style={styles.contactMain} onPress={() => openUrl(lead.website!)}>
            <Globe color="#6366f1" size={18} />
            <Text style={styles.contactText} numberOfLines={1}>{lead.website}</Text>
            <ExternalLink color="#9ca3af" size={14} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.copyBtn} onPress={() => copyToClipboard(lead.website!, 'Website')}>
            <Copy color="#6b7280" size={16} />
          </TouchableOpacity>
        </View>
      )}

      {lead.instagram && (
        <View style={styles.contactRow}>
          <TouchableOpacity style={styles.contactMain} onPress={() => openInstagram(lead.instagram!)}>
            <Instagram color="#e1306c" size={18} />
            <Text style={styles.contactText}>{lead.instagram}</Text>
            <ExternalLink color="#9ca3af" size={14} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.copyBtn} onPress={() => copyToClipboard(lead.instagram!, 'Instagram')}>
            <Copy color="#6b7280" size={16} />
          </TouchableOpacity>
        </View>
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
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  noContact: {
    fontSize: 14,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  contactMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
  },
  contactText: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  copyBtn: {
    padding: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },
});
