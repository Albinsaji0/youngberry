import { Tabs } from 'expo-router';
import { Users, MessageCircle, CheckCircle, Award, XCircle } from 'lucide-react-native';

const STAGE_TABS = [
  { name: 'index', title: 'To Contact', icon: Users, stage: 'to_contact' },
  { name: 'approached', title: 'Approached', icon: MessageCircle, stage: 'approached' },
  { name: 'accepted', title: 'Accepted', icon: CheckCircle, stage: 'accepted' },
  { name: 'onboarded', title: 'Onboarded', icon: Award, stage: 'onboarded' },
  { name: 'rejected', title: 'Rejected', icon: XCircle, stage: 'rejected' },
] as const;

export default function OutreachLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#6366f1',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e5e7eb',
        },
      }}
    >
      {STAGE_TABS.map(({ name, title, icon: Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => <Icon color={color} size={size - 4} />,
          }}
        />
      ))}
      {/* Hide detail routes from tab bar */}
      <Tabs.Screen name="[id]" options={{ href: null }} />
    </Tabs>
  );
}
