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
  if (!response.ok) return { status: response.status, user: null }
  const body = await response.json().catch(() => null)
  // Match the SDK contract: a direct user or a response with a user field.
  const user = body?.user ?? body
  if (typeof user?.id !== 'string' || !user.id.trim() || typeof user?.email !== 'string' || !user.email.trim()) {
    return { status: response.status, user: null, malformed: true }
  }
  return { status: response.status, user }
}

export async function checkSecurityAccount(account, candidateEmail) {
  try {
    const { data, error } = await supabase.auth.getSession()
    if (error?.name === 'AuthRetryableFetchError') return 'network'
    if (error || !data.session?.access_token) return 'missing'
    const result = await verifySecuritySession(data.session.access_token)
    if (!result.user) {
      if (result.malformed) return 'malformed'
      return [401, 403].includes(result.status) ? 'rejected' : 'network'
    }
    if (result.user.id !== account.id) return 'identity'
    const normalized = result.user.email.trim().toLowerCase()
    if (normalized !== account.email?.trim().toLowerCase()) {
      if (!candidateEmail) return 'email'
      return normalized === candidateEmail.trim().toLowerCase() ? 'email-target' : 'email-other'
    }
    return null
  } catch { return 'network' }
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
