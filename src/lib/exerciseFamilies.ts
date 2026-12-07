// 種目のまとまり（ファミリー）と、そのバリエーション。
// 種目を選ぶシートで「スクワット ▸ ハイバー・ローバー・フロント…」のように、たたんで出すのに使う。
// バリエーションはすべてプリセット種目（src/db/presets.ts）で、名前はそこと筋肉の辞書（muscleDictionary.ts）に揃える。
// 先頭のバリエーションが標準（もとからあるプリセット）。1 つの種目は、多くても 1 つのファミリーにだけ入れる。
// ファミリーに入らない種目（自分で追加した種目や、ディップス・レッグエクステンションなど）は、そのまま 1 行で出す。

import { PRESET_EXERCISES } from '../db/presets'

export interface ExerciseVariation {
  /** プリセット種目の id */
  id: string
  name: string
}

export interface ExerciseFamily {
  /** 一覧に出す名前 */
  name: string
  /** 種目を選ぶシートの、どの部位の見出しに出すか。バリエーションの部位と揃える */
  bodyPart: string
  /** 並び順のとおりに出す。先頭が標準 */
  variations: ExerciseVariation[]
}

const presetByName = new Map(PRESET_EXERCISES.map((p) => [p.name, p]))

/** f(ファミリー名, 部位, バリエーションの種目名（先頭が標準）) */
const f = (name: string, bodyPart: string, variations: string[]): ExerciseFamily => ({
  name,
  bodyPart,
  // プリセットに無い名前は id が空になる（exerciseFamilies.test.ts で見つける）
  variations: variations.map((v) => ({ id: presetByName.get(v)?.id ?? '', name: v })),
})

export const EXERCISE_FAMILIES: ExerciseFamily[] = [
  // --- 胸 ---
  f('ベンチプレス', '胸', [
    'ベンチプレス',
    'インクラインベンチプレス',
    'デクラインベンチプレス',
    'スミスマシンベンチプレス',
    'スミスマシンインクラインプレス',
    'チェストプレス',
    'インクラインチェストプレス',
  ]),
  f('ダンベルプレス', '胸', ['ダンベルプレス', 'インクラインダンベルプレス']),
  f('フライ', '胸', [
    'チェストフライ',
    'ダンベルフライ',
    'インクラインダンベルフライ',
    'ケーブルクロスオーバー',
    'ローケーブルクロスオーバー',
  ]),
  f('腕立て伏せ', '胸', ['腕立て伏せ', 'デクラインプッシュアップ', 'インクラインプッシュアップ']),

  // --- 背中 ---
  f('デッドリフト', '背中', [
    'デッドリフト',
    'スモウデッドリフト',
    'ルーマニアンデッドリフト',
    'トラップバーデッドリフト',
    'ハーフデッドリフト',
  ]),
  f('ラットプルダウン', '背中', [
    'ラットプルダウン',
    'ナローグリッププルダウン',
    'リバースグリップラットプルダウン',
    'ストレートアームプルダウン',
  ]),
  f('懸垂', '背中', ['懸垂', '逆手懸垂', 'アシスト懸垂']),
  f('ロウ', '背中', [
    'ベントオーバーロウ',
    'シーテッドロウ',
    'ワンハンドダンベルロウ',
    'Tバーロウ',
    'マシンロウ',
    'ペンドレイロウ',
    'インバーテッドロウ',
  ]),

  // --- 脚 ---
  f('スクワット', '脚', [
    'スクワット',
    'ハイバースクワット',
    'ローバースクワット',
    'フロントスクワット',
    'ゴブレットスクワット',
    'スミスマシンスクワット',
    'ハックスクワット',
    'ブルガリアンスクワット',
    'ボックススクワット',
    'ポーズスクワット',
    'ワイドスクワット',
  ]),
  f('レッグプレス', '脚', ['レッグプレス', '45度レッグプレス', '片足レッグプレス']),
  f('レッグカール', '脚', [
    'レッグカール',
    'ライイングレッグカール',
    'シーテッドレッグカール',
    'スタンディングレッグカール',
    'ノルディックハムストリングカール',
  ]),
  f('ランジ', '脚', ['ランジ', 'バックランジ', 'ウォーキングランジ', 'サイドランジ', 'スプリットスクワット', 'ステップアップ']),
  f('カーフレイズ', '脚', ['カーフレイズ', 'シーテッドカーフレイズ']),

  // --- 肩 ---
  f('ショルダープレス', '肩', [
    'ショルダープレス',
    'ダンベルショルダープレス',
    'マシンショルダープレス',
    'スミスマシンショルダープレス',
    'アーノルドプレス',
  ]),
  f('サイドレイズ', '肩', ['サイドレイズ', 'ケーブルサイドレイズ', 'マシンサイドレイズ', 'インクラインサイドレイズ']),
  f('リアレイズ', '肩', ['リアレイズ', 'リアデルトフライ', 'フェイスプル']),

  // --- 腕 ---
  f('カール', '腕', [
    'アームカール',
    'バーベルカール',
    'EZバーカール',
    'ダンベルカール',
    'ハンマーカール',
    'インクラインダンベルカール',
    'プリーチャーカール',
    'コンセントレーションカール',
    'ケーブルカール',
    'リバースカール',
  ]),
  f('トライセプス', '腕', [
    'トライセプスプレスダウン',
    'ローププレスダウン',
    'オーバーヘッドエクステンション',
    'スカルクラッシャー',
    'トライセプスキックバック',
    'ナローベンチプレス',
  ]),

  // --- 腹 ---
  f('腹筋', '腹', [
    'アブローラー',
    'クランチ',
    'ケーブルクランチ',
    'シットアップ',
    'レッグレイズ',
    'ハンギングレッグレイズ',
    'プランク',
    'ロシアンツイスト',
  ]),
]

const familyById = new Map<string, ExerciseFamily>()
for (const family of EXERCISE_FAMILIES) {
  for (const v of family.variations) familyById.set(v.id, family)
}

/** 種目が入っているファミリー。どれにも入っていなければ undefined */
export function familyOf(exerciseId: string): ExerciseFamily | undefined {
  return familyById.get(exerciseId)
}

export type FamilyGroup<T> =
  | { kind: 'family'; family: ExerciseFamily; items: T[] }
  | { kind: 'single'; item: T }

/**
 * 種目の並びを、ファミリーごとにまとめる。
 * ファミリーはカタログの順に並べ、中はバリエーションの順にする。その後ろに、ファミリーに入らない種目を元の順で続ける。
 * 当てはまる種目が 1 つしかないファミリーは、たたんでも意味がないので 1 行（single）にする。
 */
export function groupByFamily<T extends { id: string }>(items: T[]): FamilyGroup<T>[] {
  const byFamily = new Map<ExerciseFamily, T[]>()
  const singles: T[] = []
  for (const item of items) {
    const family = familyOf(item.id)
    if (!family) {
      singles.push(item)
      continue
    }
    const list = byFamily.get(family)
    if (list) list.push(item)
    else byFamily.set(family, [item])
  }

  const groups: FamilyGroup<T>[] = []
  for (const family of EXERCISE_FAMILIES) {
    const list = byFamily.get(family)
    if (!list) continue
    const order = new Map(family.variations.map((v, i) => [v.id, i]))
    list.sort((a, b) => order.get(a.id)! - order.get(b.id)!)
    groups.push(list.length === 1 ? { kind: 'single', item: list[0] } : { kind: 'family', family, items: list })
  }
  for (const item of singles) groups.push({ kind: 'single', item })
  return groups
}
