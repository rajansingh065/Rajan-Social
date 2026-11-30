import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

// Publishable key is intended for client apps. Keep service_role keys out of the app.
const SUPABASE_URL = 'https://shctljlyjkthyqqnvooa.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_dAIQigb0eyzTs5EhzWuU0Q_wvDr9e7i';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
