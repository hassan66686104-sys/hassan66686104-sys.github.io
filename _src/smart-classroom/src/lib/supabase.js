import { createClient } from '@supabase/supabase-js'

// Public (publishable) project credentials. Access to data is enforced by
// row level security: every teacher can only read and write their own rows.
const SUPABASE_URL = 'https://pqkaotqtwdaoolbjzpyk.supabase.co'
const SUPABASE_KEY = 'sb_publishable_6TUp8IMl-Br4lmWOxZ-JHQ_hVFHr85v'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'smart-classroom-auth' },
  realtime: { params: { eventsPerSecond: 20 } },
})

// Subscribe at module load, before checking the deployed build or mounting React.
// A recovery callback may finish before the first screen renders.
let recoveryUser = null
const recoveryListeners = new Set()
export const getRecoveryUser = () => recoveryUser
export function subscribeRecovery(listener) {
  recoveryListeners.add(listener)
  return () => recoveryListeners.delete(listener)
}
export function clearRecovery() {
  recoveryUser = null
  recoveryListeners.forEach((listener) => listener())
}
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY' && session?.user) {
    recoveryUser = { id: session.user.id, email: session.user.email }
    recoveryListeners.forEach((listener) => listener())
  } else if (event === 'SIGNED_OUT') clearRecovery()
})
