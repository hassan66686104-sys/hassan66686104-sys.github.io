import { createClient } from '@supabase/supabase-js'

// Public (publishable) project credentials. Access to data is enforced by
// row level security: every teacher can only read and write their own rows.
const SUPABASE_URL = 'https://pqkaotqtwdaoolbjzpyk.supabase.co'
const SUPABASE_KEY = 'sb_publishable_6TUp8IMl-Br4lmWOxZ-JHQ_hVFHr85v'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'smart-classroom-auth' },
  realtime: { params: { eventsPerSecond: 20 } },
})

// A read-only check for security settings. getUser() can clear stored login on
// session_not_found; the Auth endpoint alone can verify without that side effect.
export async function verifySecuritySession(accessToken) {
  const response = await fetch(SUPABASE_URL + '/auth/v1/user', {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  })
  return { status: response.status, user: response.ok ? await response.json() : null }
}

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
