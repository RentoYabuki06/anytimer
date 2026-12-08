// 筋肉ごとのセット数の集計と、紐付けの表示。
// 筋肉の分類（部位と細かい筋肉）は muscleTaxonomy.ts、種目 → 筋肉の辞書は muscleDictionary.ts にある。
// 1 セットを、いちばん多く使う筋肉に 1 セット、ほかの筋肉にはその割合ぶん（補助なら 0.5 セット）と数える。

import type { Ymd } from './date'
import { bodyPartName, exerciseName, muscleName } from '../i18n/names'
import type { T } from '../i18n/translate'
import { suggestMuscles, type SuggestionSource } from './muscleDictionary'
import {
  DETAILED_MUSCLES,
  isDetailedId,
  MUSCLES,
  shares,
  toCoarse,
  toDetailed,
  type AnyMuscleId,
  type CoarseWeights,
  type DetailedMuscleId,
  type MuscleId,
  type Weights,
} from './muscleTaxonomy'

export {
  MUSCLES,
  DETAILED_MUSCLES,
  toCoarse,
  toDetailed,
  type AnyMuscleId,
  type DetailedMuscleId,
  type MuscleId,
  type Weights,
} from './muscleTaxonomy'

/**
 * 種目が使う筋肉。利用者が決めた紐付けがあればそれを、なければ辞書からの候補を使う。
 * 返す重みは部位と細かい筋肉が混ざっていることがある。数えるときは toCoarse / toDetailed で揃える。
 */
export function musclesOf(exercise: { name: string; bodyPart: string }, override?: Weights): Weights {
  return override ?? suggestMuscles(exercise).weights
}

type SetForCount = { exerciseId: string; performedOn: Ymd }
type ExerciseForCount = { id: string; name: string; bodyPart: string }

function countSets<K extends string>(
  sets: SetForCount[],
  exercises: ExerciseForCount[],
  from: Ymd,
  to: Ymd,
  overrides: Map<string, Weights> | undefined,
  ids: K[],
  convert: (weights: Weights) => Partial<Record<K, number>>,
): Record<K, number> {
  const weights = new Map(exercises.map((e) => [e.id, convert(musclesOf(e, overrides?.get(e.id)))]))
  const totals = Object.fromEntries(ids.map((id) => [id, 0])) as Record<K, number>
  for (const s of sets) {
    if (s.performedOn < from || s.performedOn > to) continue
    const w = weights.get(s.exerciseId)
    if (!w) continue
    for (const [id, value] of Object.entries(w) as [K, number][]) totals[id] += value
  }
  return totals
}

/** from〜to（両端を含む）の、部位ごとのセット数。細かい紐付けは toCoarse で、部位の中でいちばん大きい筋肉の値として数える */
export function muscleSets(
  sets: SetForCount[],
  exercises: ExerciseForCount[],
  from: Ymd,
  to: Ymd,
  /** 利用者が決めた紐付け（種目の id → 筋肉） */
  overrides?: Map<string, Weights>,
): Record<MuscleId, number> {
  return countSets(sets, exercises, from, to, overrides, MUSCLES.map((m) => m.id), toCoarse)
}

/** from〜to（両端を含む）の、細かい筋肉ごとのセット数（マニアモード）。部位の紐付けは既定の割合で配る */
export function detailedMuscleSets(
  sets: SetForCount[],
  exercises: ExerciseForCount[],
  from: Ymd,
  to: Ymd,
  overrides?: Map<string, Weights>,
): Record<DetailedMuscleId, number> {
  return countSets(sets, exercises, from, to, overrides, DETAILED_MUSCLES.map((m) => m.id), toDetailed)
}

/** この値以上の部位を「主に使う」として見せる（主 = 1、補助 = 0.5 の間） */
export const MAIN_THRESHOLD = 0.75

/** 部位として見たときの、主に使う部位と補助の部位（MUSCLES の順） */
export function mainAndSub(weights: Weights): { main: MuscleId[]; sub: MuscleId[] } {
  const coarse = toCoarse(weights)
  const main = MUSCLES.filter((m) => (coarse[m.id] ?? 0) >= MAIN_THRESHOLD).map((m) => m.id)
  const sub = MUSCLES.filter((m) => {
    const v = coarse[m.id] ?? 0
    return v > 0 && v < MAIN_THRESHOLD
  }).map((m) => m.id)
  return { main, sub }
}

/**
 * 部位の重みを、編集用のチップ（主 = 1 / 補助 = 0.5）にそろえる。
 * 従来の重みは変わらない。細かい紐付けや中間の値は、部位にまとめてから主か補助に丸める。
 */
export function toCoarseSteps(weights: Weights): CoarseWeights {
  const coarse = toCoarse(weights)
  const out: CoarseWeights = {}
  for (const [id, v] of Object.entries(coarse) as [MuscleId, number][]) out[id] = v >= MAIN_THRESHOLD ? 1 : 0.5
  return out
}

/**
 * 紐付けを 1 行で表す（いまの言語で）。
 * 通常: 広背筋 / 補助: 上腕二頭筋、三角筋（後部）
 * マニアモード: 上腕筋 27%、腕橈骨筋 25%、上腕二頭筋（長頭）20%、ほか 3
 */
export function describeWeights(weights: Weights, detailed: boolean, t: T): string {
  const sep = t('common.listSep')
  const name = (id: AnyMuscleId) => muscleName(id, t.lang)
  if (detailed) {
    const list = shares(toDetailed(weights))
    if (list.length === 0) return t('muscles.none')
    const shown = list.slice(0, 4).map((s) => `${name(s.id)} ${Math.round(s.share * 100)}%`)
    return shown.join(sep) + (list.length > 4 ? sep + t('muscles.more', { n: list.length - 4 }) : '')
  }
  const { main, sub } = mainAndSub(weights)
  if (main.length + sub.length === 0) return t('muscles.none')
  const names = (ids: MuscleId[]) => ids.map(name).join(sep)
  return [names(main), sub.length > 0 ? t('muscles.assistList', { names: names(sub) }) : ''].filter(Boolean).join(' / ')
}

/** 筋肉の候補の出どころ（いまの言語で） */
export function sourceLabel(source: SuggestionSource, bodyPart: string, t: T): string {
  if (source.kind === 'dictionary') return t('source.dictionary', { name: exerciseName(source.name, t.lang) })
  if (source.kind === 'keyword') return t('source.keyword')
  if (source.kind === 'bodyPart') return t('source.bodyPart', { part: bodyPartName(bodyPart, t.lang) })
  return t('source.none')
}

/** 同じ紐付けか。部位・細かい筋肉のどちらの鍵も比べる（0 と鍵なしは同じ扱い） */
export function sameWeights(a: Weights, b: Weights): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Weights>
  return [...keys].every((k) => Math.abs((a[k] ?? 0) - (b[k] ?? 0)) < 1e-6)
}

/** 1 週間でこのセット数に達したら、色をいちばん濃くする */
export const FULL_SETS_PER_WEEK = 20

/** 期間の日数に合わせた「いちばん濃い色」のセット数。1 週間に満たない期間は 1 週間として扱う */
export function fullScale(days: number): number {
  return FULL_SETS_PER_WEEK * Math.max(1, days / 7)
}

/**
 * 数え方が同じになる紐付けか。鍵の形が違っても（部位 { biceps: 1 } と、それを配った細かい筋肉など）、
 * 細かい筋肉にそろえて同じなら同じとみなす。候補と同じなら保存しない、の判定に使う。
 */
export function equivalentWeights(a: Weights, b: Weights): boolean {
  if (sameWeights(a, b)) return true
  const da = toDetailed(a)
  const db = toDetailed(b)
  const keys = new Set([...Object.keys(da), ...Object.keys(db)]) as Set<DetailedMuscleId>
  return [...keys].every((k) => Math.abs((da[k] ?? 0) - (db[k] ?? 0)) < 1e-3)
}

/**
 * 細かい筋肉の紐付けは、いちばん大きい値が 1 になるようにそろえて保存する（1 セット = いちばん使う筋肉に 1 セット）。
 * 部位だけの紐付けは、補助だけ（0.5）の指定に意味があるので、そのまま残す。
 */
export function normalizeDetailed(weights: Weights): Weights {
  const entries = Object.entries(weights) as [keyof Weights, number][]
  if (!entries.some(([id]) => isDetailedId(id))) return weights
  const top = Math.max(0, ...entries.map(([, v]) => v))
  if (top <= 0 || top === 1) return weights
  return Object.fromEntries(entries.map(([id, v]) => [id, Math.round((v / top) * 1000) / 1000])) as Weights
}
