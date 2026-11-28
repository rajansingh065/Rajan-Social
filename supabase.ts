import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'अपना_SUPABASE_URL_यहाँ_डालें';
const SUPABASE_KEY = 'अपनी_PUBLISHABLE_KEY_यहाँ_डालें';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
