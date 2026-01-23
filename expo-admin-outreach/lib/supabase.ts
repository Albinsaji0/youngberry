import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://exwjlfzhguqwielyfens.supabase.co';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV4d2psZnpoZ3Vxd2llbHlmZW5zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM5MDU2OTgsImV4cCI6MjA3OTQ4MTY5OH0.wWOxLXtcqZUF9XjHS419qwBy6HZv1KRoMPbo_n_JxGM';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
