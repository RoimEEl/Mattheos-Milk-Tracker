import { useSyncExternalStore } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { db } from './db'
import { getAllRecords } from './records'
import { refreshRecords } from './recordStore'
import { onLocalChange } from './syncBus'
import { mergeRecords, type RemoteRow } from './syncMerge'

export type SyncStatus =
  | 'unconfigured'
  | 'initializing'
  | 'signed-out'
  | 'syncing'
  | 'synced'
  | 'error'
  | 'offline'

export interface SyncState {
  status: SyncStatus
  email: string | null
  lastSyncedAt: string | null
  error: string | null
}

const TABLE = 'feeding_records'
const SYNC_INTERVAL_MS = 30_000
const DEBOUNCE_MS = 400

let state: SyncState = { status: 'unconfigured', email: null, lastSyncedAt: null, error: null }
let client: SupabaseClient | null = null
let userId: string | null = null
let busy = false
let pending = false
let debounceTimer: ReturnType<typeof setTimeout> | undefined
let channel: ReturnType<SupabaseClient['channel']> | null = null
let channelUserId: string | null = null
const listeners = new Set<() => void>()

function setState(patch: Partial<SyncState>): void {
  state = { ...state, ...patch }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Current sync/auth status for UI. */
export function getSyncState(): SyncState {
  return state
}

/** Subscribe to sync status changes. */
export function useSyncState(): SyncState {
  return useSyncExternalStore(subscribe, getSyncState)
}

/** Pull remote rows, merge last-write-wins with local data, push local changes. */
export async function syncNow(): Promise<void> {
  if (!client || !userId) return
  if (busy) {
    pending = true
    return
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    setState({ status: 'offline' })
    return
  }
  busy = true
  setState({ status: 'syncing', error: null })
  try {
    const { data, error } = await client
      .from(TABLE)
      .select('id, record, updated_at, deleted')
      .eq('user_id', userId)
    if (error) throw new Error(error.message)

    const remoteRows: RemoteRow[] = (data ?? []).map((row) => ({
      id: row.id as string,
      record: (row.record as RemoteRow['record']) ?? null,
      updatedAt: new Date(row.updated_at as string).toISOString(),
      deleted: Boolean(row.deleted),
    }))

    const [localRecords, localTombstones] = await Promise.all([
      getAllRecords(),
      db.tombstones.toArray(),
    ])
    const merge = mergeRecords(localRecords, localTombstones, remoteRows)

    await db.transaction('rw', db.records, db.tombstones, async () => {
      for (const record of merge.saveLocal) await db.records.put(record)
      for (const id of merge.deleteLocal) await db.records.delete(id)
      for (const id of merge.removeTombstones) await db.tombstones.delete(id)
    })

    if (merge.pushRows.length > 0) {
      const payload = merge.pushRows.map((row) => ({
        id: row.id,
        user_id: userId,
        record: row.record,
        updated_at: row.updatedAt,
        deleted: row.deleted,
      }))
      const { error: upsertError } = await client.from(TABLE).upsert(payload, { onConflict: 'id' })
      if (upsertError) throw new Error(upsertError.message)
      const pushedTombstones = merge.pushRows.filter((row) => row.deleted).map((row) => row.id)
      if (pushedTombstones.length > 0) await db.tombstones.bulkDelete(pushedTombstones)
    }

    await refreshRecords()
    setState({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null })
  } catch (err: unknown) {
    setState({ status: 'error', error: err instanceof Error ? err.message : 'Sync failed.' })
  } finally {
    busy = false
    if (pending) {
      pending = false
      void syncNow()
    }
  }
}

/** Schedule a debounced sync after a local mutation. */
export function requestSync(): void {
  if (!client || !userId) return
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => void syncNow(), DEBOUNCE_MS)
}

function subscribeRealtime(): void {
  if (!client || !userId) return
  if (channel) {
    if (channelUserId === userId) return
    unsubscribeRealtime()
  }
  channelUserId = userId
  channel = client
    .channel(`feeding_records_sync_${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLE, filter: `user_id=eq.${userId}` },
      () => requestSync(),
    )
    .subscribe()
}

function unsubscribeRealtime(): void {
  if (client && channel) void client.removeChannel(channel)
  channel = null
  channelUserId = null
}

/** Sign in with an email and password created by the site owner in Supabase. */
export async function signInWithPassword(email: string, password: string): Promise<void> {
  if (!client) throw new Error('Sync is not configured.')
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.message)
}

/** Sign out and return to the login screen (local data stays on the device). */
export async function signOut(): Promise<void> {
  if (!client) return
  const { error } = await client.auth.signOut()
  if (error) throw new Error(error.message)
}

/**
 * Wire Supabase auth, realtime, local change, focus/online and interval sync.
 * Returns a cleanup function. With a null client sync stays unconfigured.
 */
export function initSync(supabase: SupabaseClient | null): () => void {
  if (!supabase) return () => {}
  client = supabase
  setState({ status: 'initializing', email: null, lastSyncedAt: null, error: null })

  const { data: authSubscription } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      userId = session.user.id
      setState({ email: session.user.email ?? null, error: null })
      // Defer Supabase calls out of the auth callback to avoid lock deadlocks.
      setTimeout(() => {
        subscribeRealtime()
        void syncNow()
      }, 0)
    } else {
      userId = null
      unsubscribeRealtime()
      setState({ status: 'signed-out', email: null, lastSyncedAt: null, error: null })
    }
  })

  const stopLocal = onLocalChange(requestSync)
  const onOnline = () => void syncNow()
  const onFocus = () => void syncNow()
  window.addEventListener('online', onOnline)
  window.addEventListener('focus', onFocus)
  const interval = setInterval(() => void syncNow(), SYNC_INTERVAL_MS)

  return () => {
    clearInterval(interval)
    clearTimeout(debounceTimer)
    window.removeEventListener('online', onOnline)
    window.removeEventListener('focus', onFocus)
    stopLocal()
    authSubscription.subscription.unsubscribe()
    unsubscribeRealtime()
    client = null
    userId = null
    busy = false
    pending = false
    setState({ status: 'unconfigured', email: null, lastSyncedAt: null, error: null })
  }
}
