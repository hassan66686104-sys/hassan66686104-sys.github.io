import { createClient } from '@supabase/supabase-js'

// Public (publishable) project credentials. Access to data is enforced by
// row level security: every teacher can only read and write their own rows.
const SUPABASE_URL = 'https://pqkaotqtwdaoolbjzpyk.supabase.co'
const SUPABASE_KEY = 'sb_publishable_6TUp8IMl-Br4lmWOxZ-JHQ_hVFHr85v'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'smart-classroom-auth' },
  realtime: { params: { eventsPerSecond: 20 } },
})
