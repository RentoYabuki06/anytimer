// 筋肉の一覧と、筋肉ごとのセット数の集計。種目 → 筋肉の辞書は muscleDictionary.ts にある。
// 主に使う筋肉は 1 セット、補助的に使う筋肉は 0.5 セットと数える。

import type { Ymd } from './date'
import { suggestMuscles } from './muscleDictionary'

export type MuscleId =
  | 'chestUpper'
  | 'chestLower'
  | 'deltFront'
  | 'deltSide'
  | 'deltRear'
  | 'traps'
  | 'lats'
  | 'erectors'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'glutes'
  | 'quads'
  | 'hams'
  | 'calves'

export const MUSCLES: { id: MuscleId; name: string; group: string }[] = [
  { id: 'chestUpper', name: '大胸筋（上部）', group: '胸' },
  { id: 'chestLower', name: '大胸筋（中部・下部）', group: '胸' },
  { id: 'deltFront', name: '三角筋（前部）', group: '肩' },
  { id: 'deltSide', name: '三角筋（中部）', group: '肩' },
  { id: 'deltRear', name: '三角筋（後部）', group: '肩' },
  { id: 'traps', name: '僧帽筋', group: '背中' },
  { id: 'lats', name: '広背筋', group: '背中' },
  { id: 'erectors', name: '脊柱起立筋', group: '背中' },
  { id: 'biceps', name: '上腕二頭筋', group: '腕' },
  { id: 'triceps', name: '上腕三頭筋', group: '腕' },
  { id: 'forearms', name: '前腕', group: '腕' },
  { id: 'abs', name: '腹直筋', group: '腹' },
  { id: 'obliques', name: '腹斜筋', group: '腹' },
  { id: 'glutes', name: '臀筋', group: '脚' },
  { id: 'quads', name: '大腿四頭筋', group: '脚' },
  { id: 'hams', name: 'ハムストリングス', group: '脚' },
  { id: 'calves', name: 'ふくらはぎ', group: '脚' },
]

export type Weights = Partial<Record<MuscleId, number>>

/** 種目が使う筋肉。利用者が決めた紐付けがあればそれを、なければ辞書からの候補を使う */
export function musclesOf(exercise: { name: string; bodyPart: string }, override?: Weights): Weights {
  return override ?? suggestMuscles(exercise).weights
}

/** from〜to（両端を含む）の、筋肉ごとのセット数 */
export function muscleSets(
  sets: { exerciseId: string; performedOn: Ymd }[],
  exercises: { id: string; name: string; bodyPart: string }[],
  from: Ymd,
  to: Ymd,
  /** 利用者が決めた紐付け（種目の id → 筋肉） */
  overrides?: Map<string, Weights>,
): Record<MuscleId, number> {
  const weights = new Map(exercises.map((e) => [e.id, musclesOf(e, overrides?.get(e.id))]))
  const totals = Object.fromEntries(MUSCLES.map((m) => [m.id, 0])) as Record<MuscleId, number>
  for (const s of sets) {
    if (s.performedOn < from || s.performedOn > to) continue
    const w = weights.get(s.exerciseId)
    if (!w) continue
    for (const [id, value] of Object.entries(w)) totals[id as MuscleId] += value
  }
  return totals
}

/** 紐付けを 1 行で表す。例: 広背筋 / 補助: 上腕二頭筋、三角筋（後部） */
export function describeWeights(weights: Weights): string {
  const names = (value: number) => MUSCLES.filter((m) => weights[m.id] === value).map((m) => m.name)
  const main = names(1)
  const sub = names(0.5)
  if (main.length + sub.length === 0) return '紐付けなし'
  return [main.join('、'), sub.length > 0 ? `補助: ${sub.join('、')}` : ''].filter(Boolean).join(' / ')
}

export function sameWeights(a: Weights, b: Weights): boolean {
  return MUSCLES.every((m) => (a[m.id] ?? 0) === (b[m.id] ?? 0))
}

/** 1 週間でこのセット数に達したら、色をいちばん濃くする */
export const FULL_SETS_PER_WEEK = 20

/** 期間の日数に合わせた「いちばん濃い色」のセット数。1 週間に満たない期間は 1 週間として扱う */
export function fullScale(days: number): number {
  return FULL_SETS_PER_WEEK * Math.max(1, days / 7)
}
