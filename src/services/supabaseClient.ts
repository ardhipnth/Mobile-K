import 'react-native-url-polyfill/auto';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { IS_ENV_VALID, SUPABASE_KEY, SUPABASE_URL } from '@/constants/env';
import { getAccessToken } from '@/utils/secureStore';

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!IS_ENV_VALID) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Periksa EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_KEY.',
    );
  }

  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
      accessToken: async () => {
        const token = await getAccessToken();
        return token && !token.startsWith('local:') ? token : null;
      },
    });
  }

  return client;
}
