// ランキングの材料。サーバーの関数 group_daily_stats が返す形と同じ。

import type { Ymd } from './date'
import { bestE1rmByDay, volumeByDay, type SetLike } from './metrics'

export interface GroupMember {
  user_id: string
  display_name: string
  avatar_url: string | null
  weekly_goal: number
}

export interface GroupStats {
  members: GroupMember[]
  /** 日ごとの総挙上量 */
  days: { u: string; d: Ymd; v: number }[]
  /** 選んだ種目の、日ごとの最高推定 1RM */
  e1rm: { u: string; d: Ymd; e: number }[]
}

/** 端末にあるセットから、サーバーと同じ形の集計を作る（ローカルモードのモック表示用） */
export function statsFromSets(people: { member: GroupMember; sets: SetLike[] }[], exerciseId: string): GroupStats {
  return {
    members: people.map((p) => p.member),
    days: people.flatMap((p) => volumeByDay(p.sets).map((x) => ({ u: p.member.user_id, d: x.date, v: x.value }))),
    e1rm: people.flatMap((p) =>
      bestE1rmByDay(p.sets, exerciseId).map((x) => ({ u: p.member.user_id, d: x.date, e: x.value })),
    ),
  }
}
