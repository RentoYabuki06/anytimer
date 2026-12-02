import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import { DEFAULT_PROFILE, getProfile, type AppDb, type ExerciseRow, type Profile, type SetRow } from '../db'
import { today, type Ymd } from '../lib/date'
import type { SyncEngine, SyncState } from '../sync/sync'

export interface AppCtx {
  userId: string
  db: AppDb
  sync: SyncEngine
  /** local = Supabase 未設定。記録は端末内だけに保存される */
  mode: 'cloud' | 'local'
}

export const AppContext = createContext<AppCtx | null>(null)

export function useApp(): AppCtx {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('AppProvider の外で useApp が呼ばれた')
  return ctx
}

export function useSyncState(): SyncState {
  const { sync } = useApp()
  return useSyncExternalStore(sync.subscribe, sync.getState)
}

/** まだサーバーに送っていない行の数 */
export function usePendingCount(): number {
  const { db } = useApp()
  return (
    useLiveQuery(
      async () =>
        (await db.sets.where('dirty').equals(1).count()) +
        (await db.exercises.where('dirty').equals(1).count()),
      [db],
    ) ?? 0
  )
}

export function useProfile(): Profile {
  const { db } = useApp()
  return useLiveQuery(() => getProfile(db), [db]) ?? DEFAULT_PROFILE
}

/** 削除済みを除いた全セット。読み込み中は undefined */
export function useAllSets(): SetRow[] | undefined {
  const { db } = useApp()
  return useLiveQuery(async () => (await db.sets.toArray()).filter((s) => !s.deletedAt), [db])
}

export function useExercises(): ExerciseRow[] {
  const { db } = useApp()
  return useLiveQuery(async () => (await db.exercises.toArray()).filter((e) => !e.deletedAt), [db]) ?? []
}

/** 今日の日付。アプリを開いたまま日付が変わっても追従する */
export function useToday(): Ymd {
  const [value, setValue] = useState(today)
  useEffect(() => {
    const refresh = () => setValue(today())
    const timer = setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return value
}
