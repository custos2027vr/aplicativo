import { isSupabaseConfigured } from '@/lib/supabase';

export type DataSourceMode = 'mock' | 'supabase';

export function getDataSourceMode(): DataSourceMode {
  const configuredMode = process.env.EXPO_PUBLIC_DATA_SOURCE?.trim().toLowerCase();

  if (configuredMode === 'supabase' && isSupabaseConfigured) {
    return 'supabase';
  }

  return 'mock';
}
