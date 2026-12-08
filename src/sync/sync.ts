import type { SupabaseClient } from '@supabase/supabase-js'
import type { EntityTable } from 'dexie'
import { saveProfile, type AppDb, type ExerciseRow, type MuscleOverrideRow, type SetRow } from '../db'
import type { MessageKey } from '../i18n/messages/ja'
import { translate } from '../i18n/translate'
import { isCoarseId, isDetailedId, toCoarse, type Weights } from '../lib/muscleTaxonomy'

// 同期の考え方
// - 自分の記録は端末内 DB が正本。書き込みは dirty = 1 を立てて即座に終わる。
// - push: dirty な行をサーバーへ upsert し、送信中に書き換えられていなければ dirty を下ろす。
// - pull: サーバーの updated_at が前回の取得位置より新しい自分の行を取り込む。
//         端末側が dirty の行は上書きしない（次の push で端末の内容が勝つ）。

const PAGE = 1000
const PUSH_CHUNK = 200
/** 取得位置をこの分だけ巻き戻して取り直す。別の端末の、開始が早く確定が遅かった書き込みを拾うため */
const CURSOR_OVERLAP_MS = 60_000
const EPOCH = '1970-01-01T00:00:00Z'

/** 同期のどこで失敗したか。文言は src/i18n/messages/ の 'sync.*'（{message} にサーバーからのエラー文） */
export type SyncErrorKey = Extract<MessageKey, `sync.${string}`>

/** 同期の失敗。画面では key をいまの言語で訳して出す。message は日本語（ログ用） */
export class SyncError extends Error {
  readonly key: SyncErrorKey
  readonly detail: string
  constructor(key: SyncErrorKey, detail: string) {
    super(translate('ja', key, { message: detail }))
    this.name = 'SyncError'
    this.key = key
    this.detail = detail
  }
}

interface RemoteSet {
  id: string
  exercise_id: string
  performed_on: string
  weight_kg: number
  reps: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

interface RemoteExercise {
  id: string
  owner_id: string | null
  name: string
  body_part: string
  updated_at: string
  deleted_at: string | null
}

interface RemoteMuscleOverride {
  exercise_id: string
  weights: RemoteWeights
  updated_at: string
  deleted_at: string | null
}

const SET_COLUMNS = 'id, exercise_id, performed_on, weight_kg, reps, created_at, updated_at, deleted_at'
const EXERCISE_COLUMNS = 'id, owner_id, name, body_part, updated_at, deleted_at'

export function setFromRemote(r: RemoteSet): SetRow {
  return {
    id: r.id,
    exerciseId: r.exercise_id,
    performedOn: r.performed_on,
    weightKg: Number(r.weight_kg),
    reps: r.reps,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    dirty: 0,
    rev: 0,
  }
}

export function exerciseFromRemote(r: RemoteExercise): ExerciseRow {
  return {
    id: r.id,
    ownerId: r.owner_id,
    name: r.name,
    bodyPart: r.body_part,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    dirty: 0,
    rev: 0,
  }
}

// ---------------------------------------------------------------------------
// 紐付けの weights（exercise_muscles.weights、jsonb）の形
//
// 部位だけの紐付けは、従来どおり {"lats": 1, "biceps": 0.5} のまま送る。
// 細かい筋肉を含む紐付け（マニアモード）は、部位にまとめた値を表に置き、元の内容を "_detail" に入れて送る。
//   例: {"biceps": 1, "forearms": 0.93, "_detail": {"brachialis": 1, "brachioradialis": 0.93, ...}}
// こうすると、細かい筋肉を知らない古い版のアプリも、表の部位の値で正しく数えられる
// （古い版は知らない鍵を数えず、編集しても "_detail" をそのまま残す）。
// 古い版が部位の値を書き換えたときは、表の値と "_detail" が合わなくなるので、表の値を正とする。
// ---------------------------------------------------------------------------

/** サーバーの weights の中で、細かい紐付けを入れておく鍵 */
export const DETAIL_KEY = '_detail'

export type RemoteWeights = Record<string, number | Record<string, number>>

/** 古い版が丸めずに扱えるよう、表に置く部位の値は小数 2 桁にする */
const round2 = (v: number) => Math.round(v * 100) / 100

function numericEntries(value: unknown): Weights {
  const out: Record<string, number> = {}
  if (!value || typeof value !== 'object') return out
  for (const [k, v] of Object.entries(value)) if (typeof v === 'number' && Number.isFinite(v)) out[k] = v
  return out as Weights
}

function coarseSummary(weights: Weights): Record<string, number> {
  return Object.fromEntries(Object.entries(toCoarse(weights)).map(([k, v]) => [k, round2(v)]))
}

/** 端末の紐付け → サーバーに送る weights */
export function encodeWeights(weights: Weights): RemoteWeights {
  if (!Object.keys(weights).some(isDetailedId)) return { ...weights } as RemoteWeights
  return { ...coarseSummary(weights), [DETAIL_KEY]: { ...weights } as Record<string, number> }
}

/** サーバーの weights → 端末の紐付け */
export function decodeWeights(remote: RemoteWeights | null | undefined): Weights {
  const top = numericEntries(remote)
  const detail = remote?.[DETAIL_KEY]
  if (!detail || typeof detail !== 'object') return top
  const original = numericEntries(detail)
  const expected = coarseSummary(original)
  const shown: Record<string, number> = Object.fromEntries(Object.entries(top).filter(([k]) => isCoarseId(k)))
  const keys = new Set([...Object.keys(expected), ...Object.keys(shown)])
  const unchanged = [...keys].every((k) => Math.abs((expected[k] ?? 0) - (shown[k] ?? 0)) < 0.006)
  return unchanged ? original : top
}

export function muscleOverrideFromRemote(r: RemoteMuscleOverride): MuscleOverrideRow {
  return { id: r.exercise_id, weights: decodeWeights(r.weights), updatedAt: r.updated_at, deletedAt: r.deleted_at, dirty: 0, rev: 0 }
}

type SyncRow = { id: string; dirty: 0 | 1; rev: number }

/** サーバーから来た行を端末に取り込む。端末側に未送信の変更がある行は残す。 */
export async function mergeRemote<T extends SyncRow>(table: EntityTable<T, 'id'>, remote: T[]) {
  if (remote.length === 0) return
  const db = table.db
  await db.transaction('rw', table, async () => {
    // Dexie の型は主キーの型を一般化したままだと解決できないので、ここだけ緩める
    const t = table as unknown as EntityTable<SyncRow, 'id'>
    const locals = await t.bulkGet(remote.map((r) => r.id))
    const accepted = remote.filter((_, i) => !locals[i]?.dirty)
    await t.bulkPut(accepted)
  })
}

/** 送信が済んだ行の dirty を下ろす。送信中に書き換えられた行（rev が進んだ行）はそのまま残す。 */
export async function markPushed<T extends SyncRow>(table: EntityTable<T, 'id'>, pushed: T[]) {
  const db = table.db
  await db.transaction('rw', table, async () => {
    const t = table as unknown as EntityTable<SyncRow, 'id'>
    const current = await t.bulkGet(pushed.map((r) => r.id))
    const done = pushed.filter((r, i) => current[i]?.rev === r.rev).map((r) => r.id)
    await t.where('id').anyOf(done).modify({ dirty: 0 })
  })
}

async function pushAll(db: AppDb, sb: SupabaseClient, userId: string) {
  // sets は exercises を参照するので、種目を先に送る
  const exercises = await db.exercises.where('dirty').equals(1).toArray()
  for (let i = 0; i < exercises.length; i += PUSH_CHUNK) {
    const chunk = exercises.slice(i, i + PUSH_CHUNK)
    const { error } = await sb.from('exercises').upsert(
      chunk.map((e) => ({
        id: e.id,
        owner_id: userId,
        name: e.name,
        body_part: e.bodyPart,
        deleted_at: e.deletedAt,
      })),
    )
    if (error) throw new SyncError('sync.pushExercises', error.message)
    await markPushed(db.exercises, chunk)
  }

  const overrides = await db.muscleOverrides.where('dirty').equals(1).toArray()
  for (let i = 0; i < overrides.length; i += PUSH_CHUNK) {
    const chunk = overrides.slice(i, i + PUSH_CHUNK)
    const { error } = await sb.from('exercise_muscles').upsert(
      chunk.map((o) => ({ user_id: userId, exercise_id: o.id, weights: encodeWeights(o.weights), deleted_at: o.deletedAt })),
      { onConflict: 'user_id,exercise_id' },
    )
    if (error) throw new SyncError('sync.pushMuscles', error.message)
    await markPushed(db.muscleOverrides, chunk)
  }

  const sets = await db.sets.where('dirty').equals(1).toArray()
  for (let i = 0; i < sets.length; i += PUSH_CHUNK) {
    const chunk = sets.slice(i, i + PUSH_CHUNK)
    const { error } = await sb.from('sets').upsert(
      chunk.map((s) => ({
        id: s.id,
        user_id: userId,
        exercise_id: s.exerciseId,
        performed_on: s.performedOn,
        weight_kg: s.weightKg,
        reps: s.reps,
        created_at: s.createdAt,
        deleted_at: s.deletedAt,
      })),
    )
    if (error) throw new SyncError('sync.pushSets', error.message)
    await markPushed(db.sets, chunk)
  }
}

async function readCursor(db: AppDb, key: string): Promise<string> {
  const saved = (await db.meta.get(key))?.value as string | undefined
  if (!saved) return EPOCH
  return new Date(Date.parse(saved) - CURSOR_OVERLAP_MS).toISOString()
}

async function pullSets(db: AppDb, sb: SupabaseClient, userId: string) {
  const since = await readCursor(db, 'cursor:sets')
  let newest: string | null = null
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from('sets')
      .select(SET_COLUMNS)
      .eq('user_id', userId)
      .gt('updated_at', since)
      .order('updated_at')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new SyncError('sync.pullSets', error.message)
    const rows = data as RemoteSet[]
    await mergeRemote(db.sets, rows.map(setFromRemote))
    if (rows.length > 0) newest = rows[rows.length - 1].updated_at
    if (rows.length < PAGE) break
  }
  if (newest) await db.meta.put({ key: 'cursor:sets', value: newest })
}

async function pullExercises(db: AppDb, sb: SupabaseClient, userId: string) {
  const since = await readCursor(db, 'cursor:exercises')
  let newest: string | null = null
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from('exercises')
      .select(EXERCISE_COLUMNS)
      .or(`owner_id.is.null,owner_id.eq.${userId}`)
      .gt('updated_at', since)
      .order('updated_at')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new SyncError('sync.pullExercises', error.message)
    const rows = data as RemoteExercise[]
    await mergeRemote(db.exercises, rows.map(exerciseFromRemote))
    if (rows.length > 0) newest = rows[rows.length - 1].updated_at
    if (rows.length < PAGE) break
  }
  if (newest) await db.meta.put({ key: 'cursor:exercises', value: newest })
}

async function pullMuscleOverrides(db: AppDb, sb: SupabaseClient, userId: string) {
  const since = await readCursor(db, 'cursor:exercise_muscles')
  let newest: string | null = null
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from('exercise_muscles')
      .select('exercise_id, weights, updated_at, deleted_at')
      .eq('user_id', userId)
      .gt('updated_at', since)
      .order('updated_at')
      .order('exercise_id')
      .range(from, from + PAGE - 1)
    if (error) throw new SyncError('sync.pullMuscles', error.message)
    const rows = data as RemoteMuscleOverride[]
    await mergeRemote(db.muscleOverrides, rows.map(muscleOverrideFromRemote))
    if (rows.length > 0) newest = rows[rows.length - 1].updated_at
    if (rows.length < PAGE) break
  }
  if (newest) await db.meta.put({ key: 'cursor:exercise_muscles', value: newest })
}

async function pullProfile(db: AppDb, sb: SupabaseClient, userId: string) {
  const { data, error } = await sb
    .from('profiles')
    .select('display_name, avatar_url, weekly_goal')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw new SyncError('sync.pullProfile', error.message)
  if (data) {
    await saveProfile(db, {
      displayName: data.display_name,
      avatarUrl: data.avatar_url,
      weeklyGoal: data.weekly_goal,
    })
  }
}

export async function syncOnce(db: AppDb, sb: SupabaseClient, userId: string) {
  await pushAll(db, sb, userId)
  await pullExercises(db, sb, userId)
  await pullSets(db, sb, userId)
  await pullMuscleOverrides(db, sb, userId)
  await pullProfile(db, sb, userId)
}

// ---------------------------------------------------------------------------
// 同期の実行管理（同時に 1 本だけ走らせる）
// ---------------------------------------------------------------------------

export interface SyncState {
  /** offline = ログインのセッションがなく、いまは送れない */
  status: 'idle' | 'syncing' | 'error' | 'offline'
  lastSyncedAt: number | null
  /** 失敗したとき。key があれば画面で訳し（{message} に message を差し込む）、なければ message をそのまま出す */
  error: { key: SyncErrorKey | null; message: string } | null
}

export interface SyncEngine {
  /** 同期を頼む。走っている最中なら、終わったあとにもう一度走る */
  request: () => Promise<void>
  getState: () => SyncState
  subscribe: (listener: () => void) => () => void
}

export function createSyncEngine(db: AppDb, sb: SupabaseClient | null, userId: string): SyncEngine {
  let state: SyncState = { status: sb ? 'idle' : 'offline', lastSyncedAt: null, error: null }
  const listeners = new Set<() => void>()
  let running: Promise<void> | null = null
  let again = false

  const set = (next: Partial<SyncState>) => {
    state = { ...state, ...next }
    listeners.forEach((l) => l())
  }

  const run = async () => {
    if (!sb) return
    do {
      again = false
      const { data } = await sb.auth.getSession()
      if (data.session?.user.id !== userId) {
        set({ status: 'offline' })
        return
      }
      set({ status: 'syncing', error: null })
      try {
        await syncOnce(db, sb, userId)
        set({ status: 'idle', lastSyncedAt: Date.now() })
      } catch (e) {
        const error =
          e instanceof SyncError
            ? { key: e.key, message: e.detail }
            : { key: null, message: e instanceof Error ? e.message : String(e) }
        set({ status: 'error', error })
        return
      }
    } while (again)
  }

  return {
    request: () => {
      if (running) {
        again = true
        return running
      }
      running = run().finally(() => {
        running = null
      })
      return running
    },
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
