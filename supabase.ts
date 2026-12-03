import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types/database.types';
import 'react-native-url-polyfill/auto';

// Publishable key is intended for client apps. Keep service_role keys out of the app.
const SUPABASE_URL = 'https://shctljlyjkthyqqnvooa.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_dAIQigb0eyzTs5EhzWuU0Q_wvDr9e7i';

const webStorage = {
  getItem: async (key: string) => {
    try { return typeof window === 'undefined' ? null : window.localStorage.getItem(key); }
    catch { return null; }
  },
  setItem: async (key: string, value: string) => {
    try { if (typeof window !== 'undefined') window.localStorage.setItem(key, value); } catch {}
  },
  removeItem: async (key: string) => {
    try { if (typeof window !== 'undefined') window.localStorage.removeItem(key); } catch {}
  },
};

const isWebServerRender = Platform.OS === 'web' && typeof window === 'undefined';

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: Platform.OS === 'web' ? webStorage : AsyncStorage,
    autoRefreshToken: !isWebServerRender,
    persistSession: !isWebServerRender,
    detectSessionInUrl: false,
  },
});
