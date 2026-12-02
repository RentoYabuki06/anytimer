// 種目 → 使う筋肉の対応と、筋肉ごとのセット数の集計。
// 主に使う筋肉は 1 セット、補助的に使う筋肉は 0.5 セットと数える。

import type { Ymd } from './date'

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

type Weights = Partial<Record<MuscleId, number>>

/** プリセット種目（名前で引く。src/db/presets.ts と揃えること） */
const BY_EXERCISE_NAME: Record<string, Weights> = {
  ベンチプレス: { chestLower: 1, chestUpper: 0.5, deltFront: 0.5, triceps: 0.5 },
  スクワット: { quads: 1, glutes: 1, hams: 0.5, erectors: 0.5 },
  デッドリフト: { hams: 1, glutes: 1, erectors: 1, traps: 0.5, lats: 0.5, forearms: 0.5 },
  ショルダープレス: { deltFront: 1, deltSide: 0.5, triceps: 0.5 },
  ラットプルダウン: { lats: 1, biceps: 0.5, deltRear: 0.5 },
  懸垂: { lats: 1, biceps: 0.5, deltRear: 0.5, forearms: 0.5 },
  ベントオーバーロウ: { lats: 1, traps: 1, deltRear: 0.5, biceps: 0.5, erectors: 0.5 },
  シーテッドロウ: { lats: 1, traps: 1, deltRear: 0.5, biceps: 0.5 },
  インクラインベンチプレス: { chestUpper: 1, chestLower: 0.5, deltFront: 0.5, triceps: 0.5 },
  ダンベルプレス: { chestLower: 1, chestUpper: 0.5, deltFront: 0.5, triceps: 0.5 },
  チェストフライ: { chestLower: 1, deltFront: 0.5 },
  ディップス: { chestLower: 1, triceps: 1, deltFront: 0.5 },
  レッグプレス: { quads: 1, glutes: 0.5, hams: 0.5 },
  レッグエクステンション: { quads: 1 },
  レッグカール: { hams: 1 },
  ブルガリアンスクワット: { quads: 1, glutes: 1, hams: 0.5 },
  サイドレイズ: { deltSide: 1, traps: 0.5 },
  アームカール: { biceps: 1, forearms: 0.5 },
  トライセプスプレスダウン: { triceps: 1 },
  アブローラー: { abs: 1, obliques: 0.5, lats: 0.5 },
}

/** 自分で追加した種目は、部位からおおまかに割り当てる */
const BY_BODY_PART: Record<string, Weights> = {
  胸: { chestLower: 1, chestUpper: 0.5 },
  背中: { lats: 1, traps: 0.5 },
  脚: { quads: 1, glutes: 0.5, hams: 0.5 },
  肩: { deltSide: 1, deltFront: 0.5 },
  腕: { biceps: 0.5, triceps: 0.5 },
  腹: { abs: 1 },
}

export function musclesOf(exercise: { name: string; bodyPart: string }): Weights {
  return BY_EXERCISE_NAME[exercise.name] ?? BY_BODY_PART[exercise.bodyPart] ?? {}
}

/** from〜to（両端を含む）の、筋肉ごとのセット数 */
export function muscleSets(
  sets: { exerciseId: string; performedOn: Ymd }[],
  exercises: { id: string; name: string; bodyPart: string }[],
  from: Ymd,
  to: Ymd,
): Record<MuscleId, number> {
  const weights = new Map(exercises.map((e) => [e.id, musclesOf(e)]))
  const totals = Object.fromEntries(MUSCLES.map((m) => [m.id, 0])) as Record<MuscleId, number>
  for (const s of sets) {
    if (s.performedOn < from || s.performedOn > to) continue
    const w = weights.get(s.exerciseId)
    if (!w) continue
    for (const [id, value] of Object.entries(w)) totals[id as MuscleId] += value
  }
  return totals
}

/** 1 週間でこのセット数に達したら、色をいちばん濃くする */
export const FULL_SETS_PER_WEEK = 20

/** 期間の日数に合わせた「いちばん濃い色」のセット数。1 週間に満たない期間は 1 週間として扱う */
export function fullScale(days: number): number {
  return FULL_SETS_PER_WEEK * Math.max(1, days / 7)
}
