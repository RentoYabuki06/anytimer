import { describe, expect, it } from 'vitest'
import { meshLevel, meshMuscle, meshSelected, modelCoverage } from './bodyMeshes'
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

  it('部位の重みを配らない筋肉（前脛骨筋）は、部位の値で塗らない', () => {
    expect(meshLevel('tibialisAnterior', { calves: 0.8 })).toBe(0)
    expect(meshLevel('tibialisAnterior', { calves: 0.8, tibialisAnterior: 0.4 })).toBe(0.4)
    expect(meshLevel('soleus', { calves: 0.8 })).toBe(0.8)
  })

  it('部位のメッシュだけの模型: 細かい筋肉を選ぶと、属する部位のメッシュが光る', () => {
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

  it('細かい筋肉のメッシュが無ければ、同じ部位の筋肉のメッシュが光る', () => {
    const meshes = new Set<AnyMuscleId>(['obliquesExternal', 'rectusAbdominis'])
    expect(meshSelected('obliquesExternal', 'obliquesInternal', meshes)).toBe(true)
    expect(meshSelected('rectusAbdominis', 'obliquesInternal', meshes)).toBe(false)
  })

  it('選んだ筋肉が模型でどう光るか', () => {
    expect(modelCoverage('brachialis')).toBe('own')
    expect(modelCoverage('biceps')).toBe('own')
    expect(modelCoverage('obliquesInternal')).toBe('parent')
    expect(modelCoverage('obliques')).toBe('own')
  })
})
