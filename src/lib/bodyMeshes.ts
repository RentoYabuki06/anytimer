// 人体模型のメッシュと筋肉の対応。
// 模型（public/model/body.json）の筋肉のメッシュは、細かい筋肉の id ごとに分かれている（scripts/build-body-model.mjs）。
// 部位の id のメッシュがあっても、同じように扱える:
//   - 色: メッシュの id の筋肉の濃さを使う。細かい筋肉のメッシュに濃さが無ければ（マニアモードを切っているとき）、
//         属する部位の濃さを使う。ただし部位の重みを配らない筋肉（前脛骨筋）には使わない
//   - 選択: 部位を選ぶと、その部位のメッシュと、属する細かい筋肉のメッシュがすべて光る。
//           細かい筋肉を選んだとき、その筋肉のメッシュが無ければ、属する部位のメッシュ（部位全体）が光る

import {
  childrenOf,
  DETAILED_MUSCLES,
  isCoarseId,
  isDetailedId,
  parentOf,
  type AnyMuscleId,
  type DetailedMuscleId,
} from './muscleTaxonomy'

/**
 * 模型に専用のメッシュが無い細かい筋肉。元データ（BodyParts3D）に形状が無いもの。
 * public/model/body.json と揃っているかは scripts/body-model.test.ts で確かめる。
 */
export const UNMODELED_MUSCLES: readonly DetailedMuscleId[] = ['obliquesInternal']

const UNMODELED = new Set<AnyMuscleId>(UNMODELED_MUSCLES)
/** 部位の重みを配らない細かい筋肉。部位の濃さで塗ると、関係ない種目で光ってしまう */
const NO_SPLIT = new Set<AnyMuscleId>(DETAILED_MUSCLES.filter((m) => m.split === 0).map((m) => m.id))

/** メッシュが表す筋肉。集計の対象でないメッシュ（other、skin）は null */
export function meshMuscle(meshId: string): AnyMuscleId | null {
  return isCoarseId(meshId) || isDetailedId(meshId) ? meshId : null
}

/** メッシュの色の濃さ（0〜1） */
export function meshLevel(muscle: AnyMuscleId, levels: Partial<Record<AnyMuscleId, number>>): number {
  const fallback = isDetailedId(muscle) && !NO_SPLIT.has(muscle) ? levels[parentOf(muscle)] : undefined
  const level = levels[muscle] ?? fallback ?? 0
  return Math.min(1, Math.max(0, level))
}

/** 選んだ筋肉に合わせて、このメッシュを光らせるか。meshes は模型にあるメッシュの筋肉 */
export function meshSelected(
  muscle: AnyMuscleId,
  selected: AnyMuscleId | null,
  meshes: ReadonlySet<AnyMuscleId>,
): boolean {
  if (!selected) return false
  if (muscle === selected) return true
  // 部位を選んだ: 属する細かい筋肉のメッシュも光らせる
  if (isCoarseId(selected)) return isDetailedId(muscle) && parentOf(muscle) === selected
  // 細かい筋肉を選んだが、そのメッシュが無い: 属する部位のメッシュ（部位のメッシュか、同じ部位の筋肉のメッシュ）を光らせる
  return !meshes.has(selected) && parentOf(muscle) === parentOf(selected)
}

/**
 * 選んだ筋肉が、模型でどう光るか。
 * own: その筋肉（部位なら属する筋肉）のメッシュ / parent: 属する部位全体 / none: 光るメッシュが無い
 */
export function modelCoverage(id: AnyMuscleId): 'own' | 'parent' | 'none' {
  const modeled = (m: AnyMuscleId) => !UNMODELED.has(m)
  if (isCoarseId(id)) return childrenOf(id).some((c) => modeled(c.id)) ? 'own' : 'none'
  if (modeled(id)) return 'own'
  return childrenOf(parentOf(id)).some((c) => modeled(c.id)) ? 'parent' : 'none'
}
