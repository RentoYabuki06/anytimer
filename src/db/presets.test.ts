// マイグレーションの SQL と揃っているかは supabase/presets.test.ts で確かめる。
import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { openDb, type ExerciseRow } from './index'
import { PRESET_EXERCISES } from './presets'

describe('端末内 DB のプリセット', () => {
  it('新しく作った DB には、すべてのプリセットが入る', async () => {
    const db = openDb('presets-new')
    expect((await db.exercises.toArray()).map((e) => e.id).sort()).toEqual(PRESET_EXERCISES.map((p) => p.id).sort())
    db.close()
  })

  it('バージョン 2 の DB を開くと、足りないプリセットだけを足し、既にある行は書き換えない', async () => {
    const name = 'anytimer-presets-upgrade'
    const old = new Dexie(name)
    old.version(1).stores({
      sets: 'id, performedOn, exerciseId, [exerciseId+performedOn], dirty',
      exercises: 'id, dirty',
      meta: 'key',
    })
    old.version(2).stores({ muscleOverrides: 'id, dirty' })
    await old.open()
    const base = { ownerId: null, deletedAt: null, dirty: 0 as const, rev: 0 }
    const synced: ExerciseRow = { ...PRESET_EXERCISES[0], ...base, updatedAt: '2026-11-01T00:00:00Z' }
    // 自分で追加して、まだ送っていない種目
    const own: ExerciseRow = {
      id: 'own-1',
      ownerId: 'me',
      name: 'オリジナル',
      bodyPart: '胸',
      updatedAt: null,
      deletedAt: null,
      dirty: 1,
      rev: 1,
    }
    await old.table('exercises').bulkAdd([
      // サーバーから受け取った行（updatedAt あり）。上書きされてはいけない
      synced,
      ...PRESET_EXERCISES.slice(1, 20).map((p) => ({ ...p, ...base, updatedAt: null })),
      own,
    ])
    old.close()

    const db = openDb('presets-upgrade')
    const rows = await db.exercises.toArray()
    expect(rows).toHaveLength(PRESET_EXERCISES.length + 1)
    expect(await db.exercises.get(PRESET_EXERCISES[0].id)).toEqual(synced)
    expect(await db.exercises.get('own-1')).toEqual(own)
    const added = await db.exercises.get(PRESET_EXERCISES[20].id)
    expect(added).toMatchObject({ name: PRESET_EXERCISES[20].name, ownerId: null, dirty: 0, updatedAt: null })
    db.close()
  })
})
