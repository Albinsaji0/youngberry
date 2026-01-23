import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { AdminUserLite } from '@/types/crm';

interface UseAdminUsersResult {
  admins: AdminUserLite[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Hook for fetching admin users (role='admin')
 */
export function useAdminUsers(): UseAdminUsersResult {
  const [admins, setAdmins] = useState<AdminUserLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Get admin user_ids from user_roles
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin');

      if (roleError) {
        throw new Error(roleError.message);
      }

      if (!roleData || roleData.length === 0) {
        setAdmins([]);
        return;
      }

      const adminIds = roleData.map(r => r.user_id);

      // Get profile info for these admins
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, email, username, avatar_url')
        .in('user_id', adminIds);

      if (profileError) {
        throw new Error(profileError.message);
      }

      setAdmins((profileData as AdminUserLite[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch admins'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  return {
    admins,
    loading,
    error,
    refetch: fetchAdmins,
  };
}
