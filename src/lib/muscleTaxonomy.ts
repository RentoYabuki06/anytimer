// 筋肉の分類。部位（粗い区分）と、マニアモードで使う細かい筋肉（頭・部位ごと）の 2 段。
// 根拠は docs/research/muscle-contribution.md（筋肉の id もそこに合わせている）。
//
// 重みの意味: 1 セットあたりの、筋肉ごとの相対的な刺激。いちばん多く使う筋肉を 1 とし、
// ほかの筋肉はその割合（0〜1）。主に使う = 1、補助 = 0.5 という従来のデータも、そのまま当てはまる。
// 割合（%）で見せるときは、値 ÷ 値の合計。
//
// Weights の鍵には、部位の id と細かい筋肉の id のどちらも使える（混ざっていてもよい）。
// 部位として数えるときは toCoarse、細かい筋肉として数えるときは toDetailed で揃える。

/** 部位（粗い区分）。端末内 DB・サーバーの紐付けがこの id を使う（人体模型のメッシュは細かい筋肉の id） */
export type MuscleId =
  | 'chestUpper'
  | 'chestLower'
  | 'serratus'
  | 'deltFront'
  | 'deltSide'
  | 'deltRear'
  | 'rotatorCuff'
  | 'traps'
  | 'lats'
  | 'erectors'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'glutes'
  | 'hipFlexors'
  | 'adductors'
  | 'quads'
  | 'hams'
  | 'calves'

export interface CoarseMuscle {
  id: MuscleId
  name: string
  group: string
  /**
   * マニアモードのために足した部位（前鋸筋、回旋筋腱板、腸腰筋、内転筋群）。
   * 辞書の候補では使わず、細かい紐付けをしたときだけ数える。
   * マニアモードが切ってあるときは、セット数があるときだけ一覧に出す（従来の画面を変えないため）。
   */
  detailOnly?: true
}

export const MUSCLES: CoarseMuscle[] = [
  { id: 'chestUpper', name: '大胸筋（上部）', group: '胸' },
  { id: 'chestLower', name: '大胸筋（中部・下部）', group: '胸' },
  { id: 'serratus', name: '前鋸筋', group: '胸', detailOnly: true },
  { id: 'deltFront', name: '三角筋（前部）', group: '肩' },
  { id: 'deltSide', name: '三角筋（中部）', group: '肩' },
  { id: 'deltRear', name: '三角筋（後部）', group: '肩' },
  { id: 'rotatorCuff', name: '回旋筋腱板', group: '肩', detailOnly: true },
  { id: 'traps', name: '僧帽筋', group: '背中' },
  { id: 'lats', name: '広背筋', group: '背中' },
  { id: 'erectors', name: '脊柱起立筋', group: '背中' },
  { id: 'biceps', name: '上腕二頭筋', group: '腕' },
  { id: 'triceps', name: '上腕三頭筋', group: '腕' },
  { id: 'forearms', name: '前腕', group: '腕' },
  { id: 'abs', name: '腹直筋', group: '腹' },
  { id: 'obliques', name: '腹斜筋', group: '腹' },
  { id: 'glutes', name: '臀筋', group: '脚' },
  { id: 'hipFlexors', name: '腸腰筋', group: '脚', detailOnly: true },
  { id: 'adductors', name: '内転筋群', group: '脚', detailOnly: true },
  { id: 'quads', name: '大腿四頭筋', group: '脚' },
  { id: 'hams', name: 'ハムストリングス', group: '脚' },
  { id: 'calves', name: 'ふくらはぎ', group: '脚' },
]

/** マニアモードの細かい筋肉。部位の id とは重ならない名前にしている（広背筋は latissimus） */
export type DetailedMuscleId =
  | 'pecClavicular'
  | 'pecSternal'
  | 'pecAbdominal'
  | 'serratusAnterior'
  | 'deltAnterior'
  | 'deltLateral'
  | 'deltPosterior'
  | 'supraspinatus'
  | 'infraspinatusTeresMinor'
  | 'trapsUpper'
  | 'trapsMiddle'
  | 'trapsLower'
  | 'rhomboids'
  | 'latissimus'
  | 'teresMajor'
  | 'erectorSpinae'
  | 'bicepsLong'
  | 'bicepsShort'
  | 'brachialis'
  | 'tricepsLong'
  | 'tricepsLateral'
  | 'tricepsMedial'
  | 'brachioradialis'
  | 'forearmFlexors'
  | 'forearmExtensors'
  | 'rectusAbdominis'
  | 'obliquesExternal'
  | 'obliquesInternal'
  | 'gluteusMaximus'
  | 'gluteusMedMin'
  | 'tensorFasciaeLatae'
  | 'iliopsoas'
  | 'adductorMagnus'
  | 'adductorsOther'
  | 'rectusFemoris'
  | 'vastusLateralis'
  | 'vastusMedialis'
  | 'vastusIntermedius'
  | 'bicepsFemorisLong'
  | 'bicepsFemorisShort'
  | 'semitendinosus'
  | 'semimembranosus'
  | 'gastrocMedial'
  | 'gastrocLateral'
  | 'soleus'
  | 'tibialisAnterior'

export interface DetailedMuscle {
  id: DetailedMuscleId
  name: string
  /** 属する部位（ちょうど 1 つ） */
  parent: MuscleId
  /**
   * 部位の重みを細かい筋肉に配るときの割合（部位ごとに合計 1）。0 の筋肉には配らない。
   * 部位をふつうに鍛える種目での典型的な比（研究メモの表から）。頭ごとの差は根拠が薄い（信頼度 C）。
   */
  split: number
}

export const DETAILED_MUSCLES: DetailedMuscle[] = [
  // 胸。ベンチプレスの比（胸肋部 33 : 腹部 9）から
  { id: 'pecClavicular', name: '大胸筋（鎖骨部）', parent: 'chestUpper', split: 1 },
  { id: 'pecSternal', name: '大胸筋（胸肋部）', parent: 'chestLower', split: 0.8 },
  { id: 'pecAbdominal', name: '大胸筋（腹部）', parent: 'chestLower', split: 0.2 },
  { id: 'serratusAnterior', name: '前鋸筋', parent: 'serratus', split: 1 },
  // 肩
  { id: 'deltAnterior', name: '三角筋（前部）', parent: 'deltFront', split: 1 },
  { id: 'deltLateral', name: '三角筋（中部）', parent: 'deltSide', split: 1 },
  { id: 'deltPosterior', name: '三角筋（後部）', parent: 'deltRear', split: 1 },
  { id: 'supraspinatus', name: '棘上筋', parent: 'rotatorCuff', split: 0.4 },
  { id: 'infraspinatusTeresMinor', name: '棘下筋・小円筋', parent: 'rotatorCuff', split: 0.6 },
  // 背中。僧帽筋はローイング（中部・菱形筋）とシュラッグ（上部）の間をとる。肩甲挙筋は上部に含める
  { id: 'trapsUpper', name: '僧帽筋（上部）', parent: 'traps', split: 0.35 },
  { id: 'trapsMiddle', name: '僧帽筋（中部）', parent: 'traps', split: 0.25 },
  { id: 'trapsLower', name: '僧帽筋（下部）', parent: 'traps', split: 0.15 },
  { id: 'rhomboids', name: '菱形筋', parent: 'traps', split: 0.25 },
  // ラットプルダウンの比（広背筋 35 : 大円筋 10）から
  { id: 'latissimus', name: '広背筋', parent: 'lats', split: 0.78 },
  { id: 'teresMajor', name: '大円筋', parent: 'lats', split: 0.22 },
  { id: 'erectorSpinae', name: '脊柱起立筋', parent: 'erectors', split: 1 },
  // 腕。バーベルカール（長頭 25 : 短頭 25 : 上腕筋 23）とプレスダウン（長頭 38 : 外側頭 31 : 内側頭 31）から
  { id: 'bicepsLong', name: '上腕二頭筋（長頭）', parent: 'biceps', split: 0.34 },
  { id: 'bicepsShort', name: '上腕二頭筋（短頭）', parent: 'biceps', split: 0.34 },
  { id: 'brachialis', name: '上腕筋', parent: 'biceps', split: 0.32 },
  { id: 'tricepsLong', name: '上腕三頭筋（長頭）', parent: 'triceps', split: 0.38 },
  { id: 'tricepsLateral', name: '上腕三頭筋（外側頭）', parent: 'triceps', split: 0.31 },
  { id: 'tricepsMedial', name: '上腕三頭筋（内側頭）', parent: 'triceps', split: 0.31 },
  // 腕橈骨筋は前腕にある筋肉なので前腕の下に置く。前腕はカールと握りの両方で使う
  { id: 'brachioradialis', name: '腕橈骨筋', parent: 'forearms', split: 0.4 },
  { id: 'forearmFlexors', name: '前腕屈筋群', parent: 'forearms', split: 0.4 },
  { id: 'forearmExtensors', name: '前腕伸筋群', parent: 'forearms', split: 0.2 },
  // 腹。クランチ（外 18 : 内 12）とツイスト（同じ）の間
  { id: 'rectusAbdominis', name: '腹直筋', parent: 'abs', split: 1 },
  { id: 'obliquesExternal', name: '外腹斜筋', parent: 'obliques', split: 0.55 },
  { id: 'obliquesInternal', name: '内腹斜筋', parent: 'obliques', split: 0.45 },
  // 脚。中臀筋と小臀筋は MRI でもまとめて測られるので 1 つにする
  { id: 'gluteusMaximus', name: '大臀筋', parent: 'glutes', split: 0.75 },
  { id: 'gluteusMedMin', name: '中臀筋・小臀筋', parent: 'glutes', split: 0.2 },
  { id: 'tensorFasciaeLatae', name: '大腿筋膜張筋', parent: 'glutes', split: 0.05 },
  { id: 'iliopsoas', name: '腸腰筋', parent: 'hipFlexors', split: 1 },
  // スクワットの比（大内転筋 13 : その他 5）から
  { id: 'adductorMagnus', name: '大内転筋', parent: 'adductors', split: 0.7 },
  { id: 'adductorsOther', name: '長内転筋・短内転筋など', parent: 'adductors', split: 0.3 },
  // 大腿直筋はスクワットではほぼ使わず、レッグエクステンションで多く使う。その間
  { id: 'rectusFemoris', name: '大腿直筋', parent: 'quads', split: 0.16 },
  { id: 'vastusLateralis', name: '外側広筋', parent: 'quads', split: 0.28 },
  { id: 'vastusMedialis', name: '内側広筋', parent: 'quads', split: 0.28 },
  { id: 'vastusIntermedius', name: '中間広筋', parent: 'quads', split: 0.28 },
  // レッグカール（座位）とルーマニアンデッドリフトの間
  { id: 'bicepsFemorisLong', name: '大腿二頭筋（長頭）', parent: 'hams', split: 0.26 },
  { id: 'bicepsFemorisShort', name: '大腿二頭筋（短頭）', parent: 'hams', split: 0.16 },
  { id: 'semitendinosus', name: '半腱様筋', parent: 'hams', split: 0.3 },
  { id: 'semimembranosus', name: '半膜様筋', parent: 'hams', split: 0.28 },
  // 立ったカーフレイズの比（内側 42 : 外側 43 : ヒラメ筋 15）に、座ったカーフレイズを少し足す。
  // 前脛骨筋はすねの前（ふくらはぎではない）だが、下腿の筋肉としてここに置く。部位からは配らない
  { id: 'gastrocMedial', name: '腓腹筋（内側頭）', parent: 'calves', split: 0.4 },
  { id: 'gastrocLateral', name: '腓腹筋（外側頭）', parent: 'calves', split: 0.4 },
  { id: 'soleus', name: 'ヒラメ筋', parent: 'calves', split: 0.2 },
  { id: 'tibialisAnterior', name: '前脛骨筋', parent: 'calves', split: 0 },
]

export type AnyMuscleId = MuscleId | DetailedMuscleId

/** 種目 1 セットが、どの筋肉をどれだけ使うか（いちばん多く使う筋肉 = 1） */
export type Weights = Partial<Record<AnyMuscleId, number>>
export type CoarseWeights = Partial<Record<MuscleId, number>>
export type DetailedWeights = Partial<Record<DetailedMuscleId, number>>

const COARSE_BY_ID = new Map(MUSCLES.map((m) => [m.id as string, m]))
const DETAILED_BY_ID = new Map(DETAILED_MUSCLES.map((m) => [m.id as string, m]))

export const isCoarseId = (id: string): id is MuscleId => COARSE_BY_ID.has(id)
export const isDetailedId = (id: string): id is DetailedMuscleId => DETAILED_BY_ID.has(id)

/** 部位にも細かい筋肉にも使える、表示用の名前 */
export function muscleName(id: AnyMuscleId): string {
  return (COARSE_BY_ID.get(id) ?? DETAILED_BY_ID.get(id))?.name ?? id
}

export function coarseMuscle(id: MuscleId): CoarseMuscle {
  return COARSE_BY_ID.get(id)!
}

/** 細かい筋肉が属する部位。部位の id ならそのまま返す */
export function parentOf(id: AnyMuscleId): MuscleId {
  return isCoarseId(id) ? id : DETAILED_BY_ID.get(id)!.parent
}

/** 部位に属する細かい筋肉（DETAILED_MUSCLES の順） */
export function childrenOf(id: MuscleId): DetailedMuscle[] {
  return DETAILED_MUSCLES.filter((m) => m.parent === id)
}

/** 値を小数 4 桁にそろえる（浮動小数点の誤差で 0.49999… のようにならないように） */
const tidy = (v: number) => Math.round(v * 1e4) / 1e4

/** いちばん大きい値が top になるように、全体を同じ倍率で直す */
function rescale<K extends string>(sums: Map<K, number>, top: number): Partial<Record<K, number>> {
  const max = Math.max(0, ...sums.values())
  const out: Partial<Record<K, number>> = {}
  if (max <= 0 || top <= 0) return out
  for (const [id, v] of sums) if (v > 0) out[id] = tidy((v / max) * top)
  return out
}

const hasDetailed = (weights: Weights) => Object.keys(weights).some(isDetailedId)

/**
 * 部位として数える形にする。部位の値は、属する細かい筋肉のうち、いちばん大きい値にする。
 *
 * 「1 セットを、いちばん多く使う筋肉に 1 セット」という数え方を、部位の粒度でもそのまま当てはめる。
 * 足し合わせると、筋肉の多い部位（大腿四頭筋は広筋が 3 つ）ほど大きくなり、筋肉が 1 つの部位
 * （臀筋の大臀筋など）が小さく数えられてしまう。いちばん大きい値なら、マニアモードの数とも食い違わない。
 * 例: スクワットは大臀筋 1 → 臀筋 1、ハンマーカールは上腕筋 1・腕橈骨筋 0.93 → 上腕二頭筋 1・前腕 0.93。
 * 細かい筋肉を含まない（従来の）重みは、知らない鍵を除くだけでそのまま返す（集計の結果を変えない）。
 */
export function toCoarse(weights: Weights): CoarseWeights {
  const out: CoarseWeights = {}
  if (!hasDetailed(weights)) {
    for (const [id, v] of Object.entries(weights)) if (isCoarseId(id) && v && v > 0) out[id] = v
    return out
  }
  for (const [id, v] of Object.entries(weights)) {
    if (!v || v <= 0 || !(isCoarseId(id) || isDetailedId(id))) continue
    const parent = parentOf(id)
    out[parent] = tidy(Math.max(out[parent] ?? 0, v))
  }
  return out
}

/**
 * 細かい筋肉として数える形にする。部位の鍵は、部位でいちばん割合（split）の大きい筋肉に部位の値をそのまま、
 * ほかの筋肉には split ÷ いちばん大きい split を掛けた値を配り、いちばん大きい筋肉が元の最大値（ふつうは 1）
 * になるように全体を直す。
 * 例: { biceps: 1 } → 長頭 1、短頭 1、上腕筋 0.94。各頭がそれぞれ 1 セットぶん刺激を受けた、と数える。
 */
export function toDetailed(weights: Weights): DetailedWeights {
  const sums = new Map<DetailedMuscleId, number>()
  let top = 0
  const add = (id: DetailedMuscleId, v: number) => sums.set(id, (sums.get(id) ?? 0) + v)
  for (const [id, v] of Object.entries(weights)) {
    if (!v || v <= 0) continue
    if (isDetailedId(id)) {
      add(id, v)
    } else if (isCoarseId(id)) {
      // 部位でいちばん割合の大きい筋肉に部位の値をそのまま、ほかの筋肉には割合に比べたぶんを配る
      // （toCoarse は部位の中のいちばん大きい値を取るので、部位 → 細かい筋肉 → 部位で元に戻る）
      const children = childrenOf(id).filter((c) => c.split > 0)
      const maxSplit = Math.max(0, ...children.map((c) => c.split))
      for (const child of children) add(child.id, (v * child.split) / maxSplit)
    } else {
      continue
    }
    top = Math.max(top, v)
  }
  return rescale(sums, top)
}

/** 割合（%）。値 ÷ 値の合計。大きい順 */
export function shares<K extends string>(weights: Partial<Record<K, number>>): { id: K; share: number }[] {
  const entries = (Object.entries(weights) as [K, number][]).filter(([, v]) => v > 0)
  const sum = entries.reduce((a, [, v]) => a + v, 0)
  if (sum <= 0) return []
  return entries.map(([id, v]) => ({ id, share: v / sum })).sort((a, b) => b.share - a.share)
}
