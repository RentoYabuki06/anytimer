// 人体模型のデータ（public/model/body.json）のメッシュの id が、アプリの筋肉と揃っているかを確かめる。
// 模型を作り直して、メッシュのある筋肉が変わったら、このテストと src/lib/bodyMeshes.ts の UNMODELED_MUSCLES を直す。
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { UNMODELED_MUSCLES } from '../src/lib/bodyMeshes'
import { DETAILED_MUSCLES, isCoarseId, isDetailedId, MUSCLES, parentOf } from '../src/lib/muscleTaxonomy'

interface Manifest {
  min: number[]
  size: number[]
  groups: { id: string; vertexCount: number; indexCount: number }[]
}

const manifest = JSON.parse(readFileSync(new URL('../public/model/body.json', import.meta.url), 'utf8')) as Manifest
const ids = manifest.groups.map((g) => g.id)

describe('人体模型のデータ', () => {
  it('メッシュの id は、筋肉の id（部位か細かい筋肉）か other、skin で、重ならない', () => {
    for (const id of ids) expect(isCoarseId(id) || isDetailedId(id) || id === 'other' || id === 'skin', id).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('どのメッシュにも頂点と三角形がある', () => {
    for (const g of manifest.groups) {
      expect(g.vertexCount, g.id).toBeGreaterThan(0)
      expect(g.indexCount, g.id).toBeGreaterThan(0)
      expect(g.indexCount % 3, g.id).toBe(0)
    }
  })

  it('専用のメッシュが無い細かい筋肉は、決めたものだけ（内腹斜筋は元データに無い）', () => {
    const missing = DETAILED_MUSCLES.filter((m) => !ids.includes(m.id)).map((m) => m.id)
    expect(missing).toEqual(['obliquesInternal'])
    expect([...UNMODELED_MUSCLES]).toEqual(missing)
  })

  it('どの部位にも、色を塗るメッシュが 1 つ以上ある（マニアモードを切っても、前と同じ部位が塗られる）', () => {
    const covered = new Set(ids.filter((id) => isCoarseId(id) || isDetailedId(id)).map((id) => parentOf(id)))
    expect(MUSCLES.filter((m) => !covered.has(m.id)).map((m) => m.id)).toEqual([])
  })
})
