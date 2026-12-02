import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  addSet,
  clearMuscleOverride,
  copyDay,
  deleteSet,
  openDb,
  saveMuscleOverride,
  updateSet,
  type AppDb,
  type SetRow,
} from '../db'
import { PRESET_EXERCISES } from '../db/presets'
import { markPushed, mergeRemote } from './sync'

const BENCH = PRESET_EXERCISES[0].id

let db: AppDb
let n = 0
beforeEach(() => {
  db = openDb(`test-${n++}`)
})

const remote = (id: string, weightKg: number, deletedAt: string | null = null): SetRow => ({
  id,
  exerciseId: BENCH,
  performedOn: '2026-12-01',
  weightKg,
  reps: 10,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:05.000Z',
  deletedAt,
  dirty: 0,
  rev: 0,
})

describe('端末内 DB', () => {
  it('作成時にプリセット種目が入る', async () => {
    expect(await db.exercises.count()).toBe(PRESET_EXERCISES.length)
  })

  it('書き込みは dirty を立てる', async () => {
    const id = await addSet(db, { exerciseId: BENCH, performedOn: '2026-12-01', weightKg: 60, reps: 10 })
    expect(await db.sets.where('dirty').equals(1).count()).toBe(1)
    await db.sets.update(id, { dirty: 0 })
    await updateSet(db, id, { weightKg: 62.5, reps: 8 })
    const row = await db.sets.get(id)
    expect(row).toMatchObject({ weightKg: 62.5, reps: 8, dirty: 1, rev: 2 })
  })

  it('削除は deletedAt を入れるだけで、行は残す', async () => {
    const id = await addSet(db, { exerciseId: BENCH, performedOn: '2026-12-01', weightKg: 60, reps: 10 })
    await deleteSet(db, id)
    const row = await db.sets.get(id)
    expect(row?.deletedAt).not.toBeNull()
    expect(row?.dirty).toBe(1)
  })

  it('日の複製は削除済みを除き、順序を保つ', async () => {
    const t = (s: number) => new Date(Date.UTC(2026, 10, 25, 10, 0, s))
    await addSet(db, { exerciseId: BENCH, performedOn: '2026-11-25', weightKg: 60, reps: 10 }, t(1))
    const gone = await addSet(db, { exerciseId: BENCH, performedOn: '2026-11-25', weightKg: 65, reps: 8 }, t(2))
    await addSet(db, { exerciseId: BENCH, performedOn: '2026-11-25', weightKg: 70, reps: 5 }, t(3))
    await deleteSet(db, gone)
    await copyDay(db, '2026-11-25', '2026-12-02')
    const copied = await db.sets.where('performedOn').equals('2026-12-02').sortBy('createdAt')
    expect(copied.map((s) => s.weightKg)).toEqual([60, 70])
    expect(copied.every((s) => s.dirty === 1)).toBe(true)
  })
})

describe('種目と筋肉の紐付け', () => {
  it('保存・変更・取り消しのたびに未送信になり、rev が進む', async () => {
    await saveMuscleOverride(db, BENCH, { triceps: 1 })
    await saveMuscleOverride(db, BENCH, { triceps: 1, chestLower: 0.5 })
    expect(await db.muscleOverrides.get(BENCH)).toMatchObject({
      weights: { triceps: 1, chestLower: 0.5 },
      deletedAt: null,
      dirty: 1,
      rev: 2,
    })

    await db.muscleOverrides.update(BENCH, { dirty: 0 })
    await clearMuscleOverride(db, BENCH)
    const cleared = await db.muscleOverrides.get(BENCH)
    expect(cleared?.deletedAt).not.toBeNull()
    expect(cleared).toMatchObject({ dirty: 1, rev: 3 })

    // 取り消したあとに保存し直すと、また有効になる
    await saveMuscleOverride(db, BENCH, { abs: 1 })
    expect(await db.muscleOverrides.get(BENCH)).toMatchObject({ weights: { abs: 1 }, deletedAt: null, rev: 4 })
  })

  it('サーバーから来た紐付けは、端末に未送信の変更がなければ取り込む', async () => {
    const remote = { id: BENCH, weights: { lats: 1 }, updatedAt: '2026-12-01T10:00:05.000Z', deletedAt: null, dirty: 0 as const, rev: 0 }
    await mergeRemote(db.muscleOverrides, [remote])
    expect((await db.muscleOverrides.get(BENCH))?.weights).toEqual({ lats: 1 })

    await saveMuscleOverride(db, BENCH, { abs: 1 })
    await mergeRemote(db.muscleOverrides, [remote])
    expect((await db.muscleOverrides.get(BENCH))?.weights).toEqual({ abs: 1 })
  })
})

describe('mergeRemote', () => {
  it('端末にない行は取り込む', async () => {
    await mergeRemote(db.sets, [remote('a', 60)])
    expect(await db.sets.get('a')).toMatchObject({ weightKg: 60, dirty: 0 })
  })

  it('未送信の変更がある行は上書きしない', async () => {
    const id = await addSet(db, { exerciseId: BENCH, performedOn: '2026-12-01', weightKg: 80, reps: 5 })
    await mergeRemote(db.sets, [remote(id, 60), remote('b', 40)])
    expect((await db.sets.get(id))?.weightKg).toBe(80)
    expect((await db.sets.get('b'))?.weightKg).toBe(40)
  })

  it('送信済みの行はサーバーの内容で上書きする（別の端末での削除も伝わる）', async () => {
    const id = await addSet(db, { exerciseId: BENCH, performedOn: '2026-12-01', weightKg: 80, reps: 5 })
    await db.sets.update(id, { dirty: 0 })
    await mergeRemote(db.sets, [remote(id, 60, '2026-12-01T11:00:00.000Z')])
    expect(await db.sets.get(id)).toMatchObject({ weightKg: 60, deletedAt: '2026-12-01T11:00:00.000Z' })
  })
})

describe('markPushed', () => {
  it('送信した行の dirty を下ろす', async () => {
    const id = await addSet(db, { exerciseId: BENCH, performedOn: '2026-12-01', weightKg: 80, reps: 5 })
    const pushed = await db.sets.where('dirty').equals(1).toArray()
    await markPushed(db.sets, pushed)
    expect((await db.sets.get(id))?.dirty).toBe(0)
  })

  it('送信中に書き換えられた行は dirty のまま残す', async () => {
    const id = await addSet(db, { exerciseId: BENCH, performedOn: '2026-12-01', weightKg: 80, reps: 5 })
    const pushed = await db.sets.where('dirty').equals(1).toArray()
    await updateSet(db, id, { weightKg: 82.5, reps: 5 }) // 送信中の書き換え
    await markPushed(db.sets, pushed)
    expect(await db.sets.get(id)).toMatchObject({ weightKg: 82.5, dirty: 1 })
  })
})
