import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/types/database';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ??
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ??
  '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

const memoryStorage = new Map<string, string>();

const crossPlatformStorage = {
  getItem: (key: string): string | null => {
    if (typeof globalThis.localStorage !== 'undefined') {
      return globalThis.localStorage.getItem(key);
    }
    return memoryStorage.get(key) ?? null;
  },
  setItem: (key: string, value: string): void => {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(key, value);
      return;
    }
    memoryStorage.set(key, value);
  },
  removeItem: (key: string): void => {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.removeItem(key);
      return;
    }
    memoryStorage.delete(key);
  },
};

let clientInstance: SupabaseClient<Database> | null = null;
let appStateSubscribed = false;

/**
 * Retorna a instância do cliente Supabase quando configurado via variáveis de ambiente.
 * Na Fase 1 (mockups), retorna `null` sem quebrar a aplicação.
 */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured) {
    return null;
  }

  if (!clientInstance) {
    clientInstance = createClient<Database>(supabaseUrl, supabasePublishableKey, {
      auth: {
        storage: crossPlatformStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    });

    if (Platform.OS !== 'web' && !appStateSubscribed) {
      appStateSubscribed = true;
      AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          clientInstance?.auth.startAutoRefresh();
        } else {
          clientInstance?.auth.stopAutoRefresh();
        }
      });
    }
  }

  return clientInstance;
}
