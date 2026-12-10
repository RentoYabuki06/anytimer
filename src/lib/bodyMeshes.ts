// 人体模型のメッシュと筋肉の対応。
// いまの模型（public/model/body.json）は部位（粗い id）ごとのメッシュしか持たない。
// 細かい筋肉ごとのメッシュを足すとき（メッシュの id に細かい筋肉の id を使う）も、ここを通せばそのまま扱える:
//   - 色: メッシュの id の筋肉の濃さを使う。細かい筋肉のメッシュに濃さが無ければ、属する部位の濃さを使う
//   - 選択: 部位を選ぶと、その部位のメッシュと、属する細かい筋肉のメッシュがすべて光る。
//           細かい筋肉を選んだとき、その筋肉のメッシュが無ければ、属する部位のメッシュが光る

import { isCoarseId, isDetailedId, parentOf, type AnyMuscleId } from './muscleTaxonomy'

/** メッシュが表す筋肉。集計の対象でないメッシュ（other、skin）は null */
export function meshMuscle(meshId: string): AnyMuscleId | null {
  return isCoarseId(meshId) || isDetailedId(meshId) ? meshId : null
}

/** メッシュの色の濃さ（0〜1） */
export function meshLevel(muscle: AnyMuscleId, levels: Partial<Record<AnyMuscleId, number>>): number {
  const level = levels[muscle] ?? (isDetailedId(muscle) ? levels[parentOf(muscle)] : undefined) ?? 0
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
  // 細かい筋肉を選んだが、そのメッシュが無い: 属する部位のメッシュを光らせる
  return !meshes.has(selected) && muscle === parentOf(selected)
}
