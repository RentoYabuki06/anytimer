// プリセット種目が、アプリ側（src/db/presets.ts）とマイグレーションの insert で揃っているかを確かめる。
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PRESET_EXERCISES } from '../src/db/presets'

const readMigration = (file: string) => readFileSync(new URL(`./migrations/${file}`, import.meta.url), 'utf8')

/** マイグレーションの insert から、プリセットの行（id・名前・部位）を読み取る */
function presetsInSql(file: string) {
  const sql = readMigration(file)
  const insert = sql.slice(sql.indexOf('insert into public.exercises'))
  return [...insert.matchAll(/\('([0-9a-f-]{36})', null, '([^']+)', '([^']+)'\)/g)].map((m) => ({
    id: m[1],
    name: m[2],
    bodyPart: m[3],
  }))
}

describe('プリセット種目', () => {
  it('0001_init.sql と 0003_exercise_variations.sql の insert と、id・名前・部位・順番が揃っている', () => {
    const initial = presetsInSql('0001_init.sql')
    const variations = presetsInSql('0003_exercise_variations.sql')
    expect(initial).toHaveLength(20)
    expect(variations.length).toBeGreaterThan(0)
    expect([...initial, ...variations]).toEqual(PRESET_EXERCISES)
  })

  it('id は 1 から順に振った固定の値', () => {
    PRESET_EXERCISES.forEach((p, i) => {
      expect(p.id).toBe(`00000000-0000-4000-8000-${(i + 1).toString(16).padStart(12, '0')}`)
    })
  })

  it('0003 は既にある id を飛ばす（何度流しても同じになる）', () => {
    expect(readMigration('0003_exercise_variations.sql')).toMatch(/on conflict \(id\) do nothing;\s*$/)
  })
})
