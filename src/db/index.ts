import Dexie, { type EntityTable } from 'dexie'
import type { Ymd } from '../lib/date'
import type { Weights } from '../lib/muscles'
import { PRESET_EXERCISES } from './presets'

/** 端末内の行に共通する同期用の項目 */
interface Syncable {
  /** サーバーが付けた更新時刻。まだ一度も送っていなければ null */
  updatedAt: string | null
  deletedAt: string | null
  /** 1 = まだサーバーに送っていない変更がある */
  dirty: 0 | 1
  /** 端末で書き換えるたびに増やす。送信中に書き換えられたかの判定に使う */
  rev: number
}

export interface SetRow extends Syncable {
  id: string
  exerciseId: string
  performedOn: Ymd
  weightKg: number
  reps: number
  /** 端末で記録した時刻。同じ日の中の並び順に使う */
  createdAt: string
}

export interface ExerciseRow extends Syncable {
  id: string
  /** null はプリセット */
  ownerId: string | null
  name: string
  bodyPart: string
}

/** 利用者が決めた、種目 → 筋肉の紐付け。行がない種目は辞書からの候補を使う */
export interface MuscleOverrideRow extends Syncable {
  /** 種目の id */
  id: string
  weights: Weights
}

export interface Profile {
  displayName: string
  avatarUrl: string | null
  weeklyGoal: number
}

export interface MetaRow {
  key: string
  value: unknown
}

export type AppDb = Dexie & {
  sets: EntityTable<SetRow, 'id'>
  exercises: EntityTable<ExerciseRow, 'id'>
  muscleOverrides: EntityTable<MuscleOverrideRow, 'id'>
  meta: EntityTable<MetaRow, 'key'>
}

export const DEFAULT_PROFILE: Profile = { displayName: '', avatarUrl: null, weeklyGoal: 3 }

/** 端末内 DB に入れる、プリセット種目の行（まだサーバーから受け取っていない状態） */
function presetRows(): ExerciseRow[] {
  return PRESET_EXERCISES.map((p) => ({
    ...p,
    ownerId: null,
    updatedAt: null,
    deletedAt: null,
    dirty: 0 as const,
    rev: 0,
  }))
}

/** 利用者ごとに別の DB にする（同じ端末で別の人がログインしても混ざらない） */
export function openDb(userId: string): AppDb {
  const db = new Dexie(`anytimer-${userId}`) as AppDb
  db.version(1).stores({
    sets: 'id, performedOn, exerciseId, [exerciseId+performedOn], dirty',
    exercises: 'id, dirty',
    meta: 'key',
  })
  db.version(2).stores({ muscleOverrides: 'id, dirty' })
  // 3: 種目のバリエーションをプリセットに足した。populate は DB を作ったときにしか動かないので、
  // 既にある DB には、まだ無いプリセットの行だけを足す（同期で届いた行や既存の行は書き換えない）。
  db.version(3)
    .stores({ exercises: 'id, dirty' })
    .upgrade(async (tx) => {
      const table = tx.table<ExerciseRow, string>('exercises')
      const existing = new Set(await table.toCollection().primaryKeys())
      await table.bulkAdd(presetRows().filter((row) => !existing.has(row.id)))
    })
  db.on('populate', (tx) => {
    tx.table<ExerciseRow>('exercises').bulkAdd(presetRows())
  })
  return db
}

// ---------------------------------------------------------------------------
// 書き込み。必ずここを通して dirty と rev を更新する。
// ---------------------------------------------------------------------------

export async function addSet(
  db: AppDb,
  input: Pick<SetRow, 'exerciseId' | 'performedOn' | 'weightKg' | 'reps'>,
  createdAt: Date = new Date(),
): Promise<string> {
  const id = crypto.randomUUID()
  await db.sets.add({
    id,
    ...input,
    createdAt: createdAt.toISOString(),
    updatedAt: null,
    deletedAt: null,
    dirty: 1,
    rev: 1,
  })
  return id
}

export async function updateSet(db: AppDb, id: string, patch: Pick<SetRow, 'weightKg' | 'reps'>) {
  await db.sets
    .where('id')
    .equals(id)
    .modify((row) => {
      row.weightKg = patch.weightKg
      row.reps = patch.reps
      row.dirty = 1
      row.rev++
    })
}

export async function deleteSet(db: AppDb, id: string) {
  await db.sets
    .where('id')
    .equals(id)
    .modify((row) => {
      row.deletedAt = new Date().toISOString()
      row.dirty = 1
      row.rev++
    })
}

/** 別の日のセットを、並び順を保ったまま指定日に複製する */
export async function copyDay(db: AppDb, from: Ymd, to: Ymd) {
  const source = (await db.sets.where('performedOn').equals(from).sortBy('createdAt')).filter(
    (s) => !s.deletedAt,
  )
  const base = Date.now()
  await db.sets.bulkAdd(
    source.map((s, i) => ({
      id: crypto.randomUUID(),
      exerciseId: s.exerciseId,
      performedOn: to,
      weightKg: s.weightKg,
      reps: s.reps,
      createdAt: new Date(base + i).toISOString(),
      updatedAt: null,
      deletedAt: null,
      dirty: 1 as const,
      rev: 1,
    })),
  )
}

export async function addExercise(
  db: AppDb,
  ownerId: string,
  input: { name: string; bodyPart: string },
): Promise<string> {
  const id = crypto.randomUUID()
  await db.exercises.add({
    id,
    ownerId,
    name: input.name.trim(),
    bodyPart: input.bodyPart,
    updatedAt: null,
    deletedAt: null,
    dirty: 1,
    rev: 1,
  })
  return id
}

/** 種目の紐付けを保存する */
export async function saveMuscleOverride(db: AppDb, exerciseId: string, weights: Weights) {
  const current = await db.muscleOverrides.get(exerciseId)
  await db.muscleOverrides.put({
    id: exerciseId,
    weights,
    updatedAt: current?.updatedAt ?? null,
    deletedAt: null,
    dirty: 1,
    rev: (current?.rev ?? 0) + 1,
  })
}

/** 種目の紐付けを消して、辞書からの候補に戻す */
export async function clearMuscleOverride(db: AppDb, exerciseId: string) {
  await db.muscleOverrides
    .where('id')
    .equals(exerciseId)
    .modify((row) => {
      row.deletedAt = new Date().toISOString()
      row.dirty = 1
      row.rev++
    })
}

export async function getProfile(db: AppDb): Promise<Profile> {
  const row = await db.meta.get('profile')
  return (row?.value as Profile | undefined) ?? DEFAULT_PROFILE
}

export async function saveProfile(db: AppDb, profile: Profile) {
  await db.meta.put({ key: 'profile', value: profile })
}

/**
 * マニアモード（細かい筋肉ごとに見る・紐付ける）。端末内 DB の meta にだけ置き、サーバーには送らない
 * （表示の好みなので、端末ごとに決められればよい。DB は利用者ごとに分かれているので、利用者ごとの設定になる）。
 */
export async function getManiacMode(db: AppDb): Promise<boolean> {
  return (await db.meta.get('maniacMode'))?.value === true
}

export async function saveManiacMode(db: AppDb, on: boolean) {
  await db.meta.put({ key: 'maniacMode', value: on })
}
