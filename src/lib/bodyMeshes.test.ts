import { describe, expect, it } from 'vitest'
import { meshLevel, meshMuscle, meshSelected } from './bodyMeshes'
import type { AnyMuscleId } from './muscleTaxonomy'

describe('人体模型のメッシュと筋肉', () => {
  it('部位と細かい筋肉の id のメッシュは筋肉として扱い、それ以外は null', () => {
    expect(meshMuscle('biceps')).toBe('biceps')
    expect(meshMuscle('brachialis')).toBe('brachialis')
    expect(meshMuscle('other')).toBeNull()
    expect(meshMuscle('skin')).toBeNull()
  })

  it('濃さは 0〜1 に収め、細かい筋肉に値が無ければ部位の値を使う', () => {
    expect(meshLevel('biceps', { biceps: 1.4 })).toBe(1)
    expect(meshLevel('brachialis', { biceps: 0.3 })).toBe(0.3)
    expect(meshLevel('brachialis', { biceps: 0.3, brachialis: 0.6 })).toBe(0.6)
    expect(meshLevel('quads', {})).toBe(0)
  })

  it('いまの模型（部位のメッシュだけ）: 細かい筋肉を選ぶと、属する部位のメッシュが光る', () => {
    const meshes = new Set<AnyMuscleId>(['biceps', 'forearms'])
    expect(meshSelected('biceps', 'brachialis', meshes)).toBe(true)
    expect(meshSelected('forearms', 'brachioradialis', meshes)).toBe(true)
    expect(meshSelected('forearms', 'brachialis', meshes)).toBe(false)
    expect(meshSelected('biceps', 'biceps', meshes)).toBe(true)
    expect(meshSelected('biceps', null, meshes)).toBe(false)
  })

  it('細かい筋肉のメッシュがあれば、それだけが光り、部位を選ぶと属するメッシュがすべて光る', () => {
    const meshes = new Set<AnyMuscleId>(['bicepsLong', 'bicepsShort', 'brachialis'])
    expect(meshSelected('brachialis', 'brachialis', meshes)).toBe(true)
    expect(meshSelected('bicepsLong', 'brachialis', meshes)).toBe(false)
    expect(meshSelected('bicepsLong', 'biceps', meshes)).toBe(true)
    expect(meshSelected('tricepsLong', 'biceps', meshes)).toBe(false)
  })
})
