/**
 * Supabase Configuration for Awadhesh Uttrakhandi – Poetry Studio
 *
 * Replace SUPABASE_URL and SUPABASE_ANON_KEY with your project's values
 * from: Supabase Dashboard -> Project Settings -> API
 *
 * SECURITY NOTE:
 * Only use the public `anon` key here. NEVER put `service_role` key in frontend code.
 */
(function (global) {
  'use strict';

  const SUPABASE_URL = 'https://ibtlkogoqvfigosgieez.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_4FMjt6cxyAHiS2NNfAfMKw_S8LCz8B6';

  function isSupabaseConfigured() {
    return (
      Boolean(SUPABASE_URL) &&
      Boolean(SUPABASE_ANON_KEY) &&
      !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
      !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
    );
  }

  let clientInstance = null;

  function getSupabaseClient() {
    if (!isSupabaseConfigured()) {
      return null;
    }
    if (!clientInstance && global.supabase && typeof global.supabase.createClient === 'function') {
      clientInstance = global.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    }
    return clientInstance;
  }

  global.SUPABASE_CONFIG = {
    url: SUPABASE_URL,
    anonKey: SUPABASE_ANON_KEY,
    isConfigured: isSupabaseConfigured,
    getClient: getSupabaseClient
  };
})(window);
