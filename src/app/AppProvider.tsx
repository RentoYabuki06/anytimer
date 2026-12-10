import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { liveQuery } from 'dexie'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { openDb } from '../db'
import { useT } from '../i18n'
import { supabase } from '../lib/supabase'
import { LoginPage } from '../pages/LoginPage'
import { createSyncEngine } from '../sync/sync'
import { AppContext, type AppCtx } from './context'

const LAST_USER_KEY = 'anytimer:lastUser'
export const PENDING_JOIN_KEY = 'anytimer:pendingJoin'
const LOCAL_USER = 'local'
/** 記録してから同期を始めるまでの待ち時間。連続入力を 1 回の送信にまとめる */
const SYNC_DEBOUNCE_MS = 1500

// 招待リンク（/ranking?join=CODE）はログインの往復で消えるので、先に控えておく
const joinCode = new URLSearchParams(window.location.search).get('join')
if (joinCode) localStorage.setItem(PENDING_JOIN_KEY, joinCode)

/** undefined = 確認中 / null = 未ログイン */
type UserState = string | null | undefined

function useUserId(): UserState {
  const [userId, setUserId] = useState<UserState>(supabase ? undefined : LOCAL_USER)

  useEffect(() => {
    if (!supabase) return
    let cancelled = false

    supabase.auth.getSession().then(({ data, error }) => {
      if (cancelled) return
      if (data.session) {
        localStorage.setItem(LAST_USER_KEY, data.session.user.id)
        setUserId(data.session.user.id)
        return
      }
      // 圏外などでセッションを更新できなかっただけなら、前回の利用者として端末内の記録を使う。
      // ジムで電波がなくても記録できるようにするため。
      const last = localStorage.getItem(LAST_USER_KEY)
      const couldNotReach = !navigator.onLine || (error != null && isAuthRetryableFetchError(error))
      setUserId(last && couldNotReach ? last : null)
    })

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        localStorage.setItem(LAST_USER_KEY, session.user.id)
        setUserId(session.user.id)
      } else if (event === 'SIGNED_OUT') {
        localStorage.removeItem(LAST_USER_KEY)
        setUserId(null)
      }
    })
    return () => {
      cancelled = true
      data.subscription.unsubscribe()
    }
  }, [])

  return userId
}

export function AppProvider({ children }: { children: ReactNode }) {
  const userId = useUserId()
  const t = useT()

  const ctx = useMemo<AppCtx | null>(() => {
    if (!userId) return null
    const db = openDb(userId)
    return {
      userId,
      db,
      sync: createSyncEngine(db, supabase, userId),
      mode: supabase ? 'cloud' : 'local',
    }
  }, [userId])

  useEffect(() => {
    if (!ctx) return
    const { db, sync } = ctx
    void sync.request()

    const onVisible = () => {
      if (document.visibilityState === 'visible') void sync.request()
    }
    const onOnline = () => void sync.request()
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)

    // 未送信の行ができたら、少し待ってから同期する
    let timer: ReturnType<typeof setTimeout> | undefined
    const pending = liveQuery(
      async () =>
        (await db.sets.where('dirty').equals(1).count()) +
        (await db.exercises.where('dirty').equals(1).count()),
    ).subscribe((count) => {
      clearTimeout(timer)
      if (count > 0 && navigator.onLine) {
        timer = setTimeout(() => void sync.request(), SYNC_DEBOUNCE_MS)
      }
    })

    return () => {
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
      clearTimeout(timer)
      pending.unsubscribe()
      // db は閉じない。閉じると、実行中の問い合わせが失敗して画面の購読が止まる
      // （利用者ごとに 1 つ開くだけなので、開いたままで困らない）
    }
  }, [ctx])

  if (userId === undefined) {
    return <div className="grid h-full place-items-center text-muted">{t('common.loading')}</div>
  }
  if (!ctx) return <LoginPage />
  return <AppContext.Provider value={ctx}>{children}</AppContext.Provider>
}
