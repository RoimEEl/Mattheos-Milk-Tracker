import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** Create the Supabase client from env vars; null when sync is not configured. */
export function createSupabase(): SupabaseClient | null {
  const url = import.meta.env.VITE_SUPABASE_URL
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !anonKey) return null
  return createClient(url, anonKey)
}

/** The single email address allowed to request sign-in links. */
export function getSyncEmail(): string {
  return (import.meta.env.VITE_SYNC_EMAIL ?? '').trim()
}
