// 研究にもとづく、種目ごとの筋肉の割合（マニアモードの細かい筋肉）。
// 出どころは docs/research/muscle-contribution.md の 2 章の表（日本語のまとめは docs/research/README.md）。
// 割合の文字列は表の値をそのまま写し、筋肉の id だけをアプリのものに読み替える（下の ID_MAP）。
//
// 割合（%）は 1 セットの刺激の配分（合計 100、5% 未満の筋肉は含めない）。数えるときは
// いちばん大きい筋肉を 1 セット、ほかの筋肉を 割合 ÷ いちばん大きい割合 セットとする（researchWeights）。
// 鍵は辞書（muscleDictionary.ts）の種目名。ここに無い種目は、従来どおり部位の主 1 / 補助 0.5 で数える。

import { isDetailedId, type DetailedMuscleId, type DetailedWeights } from './muscleTaxonomy'

/**
 * 根拠の強さ（研究メモ 1.3）。
 * A: 複数の直接の研究が一致、B: 直接の研究が 1 つ、または間接的な研究が複数、C: 専門家の推定・ほかの種目からの外挿。
 */
export type Confidence = 'A' | 'B' | 'C'

export interface ExerciseResearch {
  /** 細かい筋肉ごとの割合（%）。合計 100 */
  shares: DetailedWeights
  /**
   * 全体の傾向についての根拠の強さ（研究メモ 1.3: 表の信頼度は全体の傾向についてのもの）。
   * 表が「B/C」のように幅で書いているときは、低いほうにする。
   */
  confidence: Confidence
  /** 表の信頼度の書き方が confidence 1 文字と違うとき、その中身（例: 'B/C'、'A（全体の傾向）/ C（頭ごとの分け方）'） */
  confidenceText?: string
  /** 表の「Key citations」の文献（R1〜。muscleReferences.ts） */
  refs: string[]
  /** 研究メモの行（節と、表の英語の種目名）。出どころをたどるため */
  source: string
  /** 表で「X と同じ」とされた種目（辞書の種目名）。割合はその種目のもの */
  sameAs?: string
}

/** 研究メモの id → アプリの細かい筋肉の id（違うものだけ）。中臀筋と小臀筋はまとめ、肩甲挙筋は僧帽筋（上部）に含める */
const ID_MAP: Record<string, DetailedMuscleId> = {
  lats: 'latissimus',
  gluteusMedius: 'gluteusMedMin',
  levatorScapulae: 'trapsUpper',
}

/** 'pecSternal 33, pecClavicular 13' → { pecSternal: 33, pecClavicular: 13 } */
export function parseShares(text: string): DetailedWeights {
  const out: DetailedWeights = {}
  for (const part of text.split(',')) {
    const m = part.trim().match(/^(\w+) (\d+)$/)
    if (!m) throw new Error(`割合を読めない: ${part}`)
    const id = ID_MAP[m[1]] ?? m[1]
    if (!isDetailedId(id)) throw new Error(`知らない筋肉: ${m[1]}`)
    out[id] = (out[id] ?? 0) + Number(m[2])
  }
  return out
}

/** 'R4–R9, R11' → ['R4', 'R5', …, 'R9', 'R11'] */
export function parseRefs(text: string): string[] {
  const out: string[] = []
  for (const part of text.split(',').map((s) => s.trim()).filter(Boolean)) {
    const range = part.match(/^R(\d+)[–-]R(\d+)$/)
    if (range) for (let n = Number(range[1]); n <= Number(range[2]); n++) out.push(`R${n}`)
    else out.push(part)
  }
  return out
}

const RESEARCH = new Map<string, ExerciseResearch>()

/** r(辞書の種目名, 研究メモの行, 割合, 信頼度, 文献, 信頼度の書き方) */
function r(name: string, source: string, shares: string, confidence: Confidence, refs: string, confidenceText?: string) {
  RESEARCH.set(name, {
    shares: parseShares(shares),
    confidence,
    ...(confidenceText ? { confidenceText } : {}),
    refs: parseRefs(refs),
    source,
  })
}

/** 表で「X と同じ」とされた行。割合は X（先に登録した種目）のものを使い、信頼度と文献はその行のもの */
function same(name: string, source: string, base: string, confidence: Confidence, refs: string, confidenceText?: string) {
  const b = RESEARCH.get(base)
  if (!b) throw new Error(`先に登録する: ${base}`)
  RESEARCH.set(name, {
    shares: { ...b.shares },
    confidence,
    ...(confidenceText ? { confidenceText } : {}),
    refs: parseRefs(refs),
    source,
    sameAs: base,
  })
}

const PATTERN_A_HEADS_C = 'A（全体の傾向）/ C（頭ごとの分け方）'

// --- 2.1 胸（プレス） ---
r('ベンチプレス', '2.1 Bench press, flat barbell (base)',
  'pecSternal 33, pecClavicular 13, pecAbdominal 9, deltAnterior 15, tricepsLateral 11, tricepsMedial 11, tricepsLong 8',
  'A', 'R4, R6, R7, R12, R14, R11', PATTERN_A_HEADS_C)
r('インクラインベンチプレス', '2.1 Bench press, incline 30–45°',
  'pecClavicular 23, pecSternal 27, deltAnterior 20, tricepsLateral 11, tricepsMedial 11, tricepsLong 8',
  'A', 'R4, R5, R6, R7, R8, R9, R10')
r('デクラインベンチプレス', '2.1 Bench press, decline (−15°)',
  'pecSternal 35, pecAbdominal 13, pecClavicular 8, deltAnterior 10, tricepsLateral 12, tricepsMedial 12, tricepsLong 10',
  'B', 'R7, R5')
same('スミスマシンベンチプレス', '2.1 Smith-machine bench', 'ベンチプレス', 'B', 'R11')
r('チェストプレス', '2.1 Machine chest press',
  'pecSternal 36, pecClavicular 10, pecAbdominal 9, deltAnterior 15, tricepsLateral 11, tricepsMedial 11, tricepsLong 8',
  'B', 'R7')
r('ダンベルプレス', '2.1 Dumbbell press, flat',
  'pecSternal 35, pecClavicular 14, pecAbdominal 9, deltAnterior 16, tricepsLateral 9, tricepsMedial 9, tricepsLong 8',
  'B', 'R11, R13')
r('インクラインダンベルプレス', '2.1 Dumbbell press, incline',
  'pecClavicular 25, pecSternal 28, deltAnterior 21, tricepsLateral 10, tricepsMedial 9, tricepsLong 7',
  'B', 'R4–R9, R11, R14')
r('ナローベンチプレス', '2.1 Close-grip bench press',
  'pecSternal 25, pecClavicular 10, pecAbdominal 5, deltAnterior 16, tricepsLateral 17, tricepsMedial 17, tricepsLong 10',
  'C', 'R11, R12, R15')

// --- 2.2 胸（フライ） ---
r('チェストフライ', '2.2 Machine fly / pec deck (base)',
  'pecSternal 50, pecClavicular 20, pecAbdominal 10, deltAnterior 15, bicepsShort 5',
  'C', 'R14, R13', 'B/C')
same('ダンベルフライ', '2.2 Dumbbell fly, flat', 'チェストフライ', 'B', 'R13, R14')
r('インクラインダンベルフライ', '2.2 Dumbbell fly, incline',
  'pecClavicular 33, pecSternal 37, deltAnterior 25, bicepsShort 5',
  'C', 'R1, R4–R6', 'B/C')
r('ケーブルクロスオーバー', '2.2 Cable fly, high-to-low',
  'pecSternal 50, pecAbdominal 22, pecClavicular 8, deltAnterior 10, lats 5, bicepsShort 5',
  'C', 'R7, R5')
r('ローケーブルクロスオーバー', '2.2 Cable fly, low-to-high',
  'pecClavicular 40, pecSternal 25, deltAnterior 28, bicepsShort 7',
  'C', 'R4, R6, R8')

// --- 2.3 胸（自重） ---
r('腕立て伏せ', '2.3 Push-up, standard (base)',
  'pecSternal 30, pecClavicular 12, pecAbdominal 8, deltAnterior 15, tricepsLateral 9, tricepsMedial 9, tricepsLong 6, serratusAnterior 6, rectusAbdominis 5',
  'B', 'R15, R16, R17')
r('デクラインプッシュアップ', '2.3 Push-up, decline (feet up)',
  'pecClavicular 20, pecSternal 25, pecAbdominal 5, deltAnterior 19, tricepsLateral 9, tricepsMedial 9, tricepsLong 6, serratusAnterior 7',
  'C', 'R4, R6')
r('インクラインプッシュアップ', '2.3 Push-up, incline (hands up)',
  'pecSternal 32, pecAbdominal 11, pecClavicular 9, deltAnterior 13, tricepsLateral 10, tricepsMedial 10, tricepsLong 7, serratusAnterior 8',
  'C', 'R7')
r('ディップス', '2.3 Dips (chest/bar dip)',
  'pecSternal 27, pecAbdominal 13, pecClavicular 6, deltAnterior 16, tricepsLateral 14, tricepsMedial 14, tricepsLong 10',
  'C', 'R18', 'B/C')

// --- 2.4 背中（デッドリフトと股関節の種目） ---
r('デッドリフト', '2.4 Deadlift, conventional (base)',
  'erectorSpinae 22, gluteusMaximus 18, adductorMagnus 12, vastusLateralis 6, vastusMedialis 5, vastusIntermedius 5, bicepsFemorisLong 6, semitendinosus 5, semimembranosus 6, trapsUpper 5, forearmFlexors 5, lats 5',
  'C', 'R29, R30, R2', 'B/C')
r('スモウデッドリフト', '2.4 Deadlift, sumo',
  'erectorSpinae 20, gluteusMaximus 18, adductorMagnus 14, adductorsOther 5, vastusLateralis 8, vastusMedialis 8, vastusIntermedius 7, bicepsFemorisLong 5, semimembranosus 5, trapsUpper 5, forearmFlexors 5',
  'B', 'R29, R69')
r('ルーマニアンデッドリフト', '2.4 Romanian deadlift',
  'gluteusMaximus 21, erectorSpinae 18, semimembranosus 16, semitendinosus 15, bicepsFemorisLong 15, adductorMagnus 10, forearmFlexors 5',
  'B', 'R31, R32, R33, R35')
r('トラップバーデッドリフト', '2.4 Trap-bar (hex) deadlift',
  'gluteusMaximus 20, erectorSpinae 17, adductorMagnus 12, vastusLateralis 9, vastusMedialis 8, vastusIntermedius 8, semimembranosus 5, semitendinosus 5, bicepsFemorisLong 5, trapsUpper 6, forearmFlexors 5',
  'B', 'R30, R2')
r('ハーフデッドリフト', '2.4 Rack pull (above knee)',
  'erectorSpinae 25, gluteusMaximus 20, trapsUpper 15, trapsMiddle 5, rhomboids 5, adductorMagnus 8, semimembranosus 5, bicepsFemorisLong 5, forearmFlexors 7, lats 5',
  'C', 'R29')
r('バックエクステンション', '2.4 Back extension (45° Roman chair)',
  'erectorSpinae 35, gluteusMaximus 25, bicepsFemorisLong 13, semimembranosus 10, semitendinosus 10, adductorMagnus 7',
  'B', 'R33')
r('グッドモーニング', '2.4 Good morning',
  'erectorSpinae 30, gluteusMaximus 23, semitendinosus 12, semimembranosus 12, bicepsFemorisLong 12, adductorMagnus 11',
  'C', 'R34, R32', 'B/C')

// --- 2.5 背中（縦に引く） ---
r('ラットプルダウン', '2.5 Lat pulldown, wide pronated, to front (base)',
  'lats 35, teresMajor 10, bicepsLong 7, bicepsShort 7, brachialis 8, brachioradialis 5, trapsLower 7, rhomboids 6, trapsMiddle 5, deltPosterior 5, infraspinatusTeresMinor 5',
  'B', 'R19, R20, R21, R22, R23, R3')
r('ナローグリッププルダウン', '2.5 Lat pulldown, narrow / neutral handle',
  'lats 33, teresMajor 10, bicepsLong 8, bicepsShort 7, brachialis 10, brachioradialis 7, rhomboids 7, trapsLower 6, trapsMiddle 5, deltPosterior 7',
  'B', 'R19, R21, R24')
r('リバースグリップラットプルダウン', '2.5 Lat pulldown, reverse (supinated) grip',
  'lats 30, teresMajor 9, bicepsLong 10, bicepsShort 10, brachialis 10, brachioradialis 5, rhomboids 7, trapsLower 7, deltPosterior 6, pecSternal 6',
  'B', 'R20, R23, R25')
r('ストレートアームプルダウン', '2.5 Straight-arm pulldown',
  'lats 40, teresMajor 15, tricepsLong 15, deltPosterior 8, pecSternal 7, pecAbdominal 5, rhomboids 5, rectusAbdominis 5',
  'C', 'R3')
r('懸垂', '2.5 Pull-up, pronated',
  'lats 32, teresMajor 9, bicepsLong 7, bicepsShort 7, brachialis 8, brachioradialis 6, trapsLower 8, infraspinatusTeresMinor 6, rhomboids 6, deltPosterior 6, pecSternal 5',
  'B', 'R25, R1')
r('逆手懸垂', '2.5 Chin-up, supinated',
  'lats 30, teresMajor 8, bicepsLong 9, bicepsShort 9, brachialis 9, brachioradialis 5, pecSternal 8, trapsLower 6, infraspinatusTeresMinor 5, rhomboids 5, deltPosterior 6',
  'B', 'R25')
same('アシスト懸垂', '2.5 Assisted pull-up', '懸垂', 'C', '')

// --- 2.6 背中（ロウなど） ---
r('ベントオーバーロウ', '2.6 Bent-over barbell row (base)',
  'lats 20, trapsMiddle 10, rhomboids 10, deltPosterior 10, teresMajor 6, trapsLower 5, infraspinatusTeresMinor 5, erectorSpinae 12, bicepsLong 5, bicepsShort 5, brachialis 7, brachioradialis 5',
  'C', 'R26, R23', 'B/C')
same('ペンドレイロウ', '2.6 Pendlay row', 'ベントオーバーロウ', 'C', '')
same('Tバーロウ', '2.6 T-bar row', 'ベントオーバーロウ', 'C', '')
r('シーテッドロウ', '2.6 Seated cable row, narrow neutral',
  'lats 24, trapsMiddle 12, rhomboids 12, deltPosterior 10, teresMajor 7, trapsLower 5, infraspinatusTeresMinor 7, bicepsLong 5, bicepsShort 5, brachialis 8, brachioradialis 5',
  'B', 'R23, R27')
r('ワンハンドダンベルロウ', '2.6 One-arm dumbbell row',
  'lats 32, teresMajor 8, trapsMiddle 9, rhomboids 9, deltPosterior 9, trapsLower 5, infraspinatusTeresMinor 5, bicepsLong 5, bicepsShort 5, brachialis 8, brachioradialis 5',
  'C', 'R26, R3')
r('マシンロウ', '2.6 Chest-supported machine row',
  'lats 23, trapsMiddle 12, rhomboids 12, deltPosterior 12, teresMajor 7, trapsLower 6, infraspinatusTeresMinor 6, bicepsLong 5, bicepsShort 5, brachialis 7, brachioradialis 5',
  'C', 'R26')
r('インバーテッドロウ', '2.6 Inverted row',
  'lats 26, trapsMiddle 11, rhomboids 11, deltPosterior 12, teresMajor 6, trapsLower 6, infraspinatusTeresMinor 6, bicepsLong 5, bicepsShort 5, brachialis 7, gluteusMaximus 5',
  'B', 'R26, R1')
r('シュラッグ', '2.6 Shrug',
  'trapsUpper 70, trapsMiddle 10, rhomboids 8, forearmFlexors 12',
  'C', 'R28', 'B/C')
r('フェイスプル', '2.6 Face pull',
  'deltPosterior 30, infraspinatusTeresMinor 20, trapsMiddle 15, rhomboids 12, trapsLower 8, trapsUpper 5, deltLateral 5, brachialis 5',
  'C', 'R39, R24')

// --- 2.7 肩 ---
r('ショルダープレス', '2.7 Overhead press, standing barbell (base)',
  'deltAnterior 30, deltLateral 20, tricepsLateral 10, tricepsMedial 10, tricepsLong 7, pecClavicular 8, trapsUpper 8, serratusAnterior 7',
  'B', 'R14, R36')
r('ダンベルショルダープレス', '2.7 Overhead press, dumbbell',
  'deltAnterior 32, deltLateral 22, tricepsLateral 8, tricepsMedial 8, tricepsLong 5, pecClavicular 8, trapsUpper 9, serratusAnterior 8',
  'B', 'R36')
r('マシンショルダープレス', '2.7 Overhead press, machine / Smith (seated)',
  'deltAnterior 32, deltLateral 18, tricepsLateral 11, tricepsMedial 11, tricepsLong 8, pecClavicular 8, trapsUpper 6, serratusAnterior 6',
  'C', 'R36', 'B/C')
r('アーノルドプレス', '2.7 Arnold press',
  'deltAnterior 35, deltLateral 20, tricepsLateral 8, tricepsMedial 8, tricepsLong 5, pecClavicular 9, trapsUpper 8, serratusAnterior 7',
  'C', '')
r('バックプレス', '2.7 Behind-the-neck press',
  'deltAnterior 24, deltLateral 26, deltPosterior 5, tricepsLateral 10, tricepsMedial 10, tricepsLong 7, trapsUpper 10, serratusAnterior 8',
  'C', '')
r('サイドレイズ', '2.7 Lateral raise, dumbbell (base)',
  'deltLateral 55, deltAnterior 13, deltPosterior 10, trapsUpper 12, supraspinatus 10',
  'B', 'R37, R14, R1', 'B（棘上筋は C）')
same('ケーブルサイドレイズ', '2.7 Lateral raise, cable', 'サイドレイズ', 'B', 'R38')
same('マシンサイドレイズ', '2.7 Lateral raise, machine', 'サイドレイズ', 'C', 'R38')
same('インクラインサイドレイズ', '2.7 Lateral raise, incline (lying/leaning)', 'サイドレイズ', 'C', 'R54, R76')
r('フロントレイズ', '2.7 Front raise',
  'deltAnterior 55, pecClavicular 20, deltLateral 10, trapsUpper 5, serratusAnterior 5, bicepsLong 5',
  'B', 'R37')
r('リアレイズ', '2.7 Rear-delt raise / reverse fly',
  'deltPosterior 45, infraspinatusTeresMinor 15, trapsMiddle 12, rhomboids 10, deltLateral 10, trapsLower 8',
  'B', 'R39, R1')
// 表の同じ行（rear-delt raise と reverse fly をまとめた行）
r('リアデルトフライ', '2.7 Rear-delt raise / reverse fly',
  'deltPosterior 45, infraspinatusTeresMinor 15, trapsMiddle 12, rhomboids 10, deltLateral 10, trapsLower 8',
  'B', 'R39, R1')
r('アップライトロウ', '2.7 Upright row',
  'deltLateral 35, trapsUpper 22, deltAnterior 15, deltPosterior 5, supraspinatus 7, bicepsLong 5, brachialis 6, brachioradialis 5',
  'B', 'R40')

// --- 2.8 腕（肘を曲げる） ---
r('アームカール', '2.8 Barbell curl, straight bar (base)',
  'bicepsLong 25, bicepsShort 25, brachialis 23, brachioradialis 17, forearmFlexors 5, deltAnterior 5',
  'B', 'R41, R42, R43, R49')
r('EZバーカール', '2.8 EZ-bar curl',
  'bicepsLong 24, bicepsShort 24, brachialis 24, brachioradialis 18, forearmFlexors 5, deltAnterior 5',
  'C', 'R43', 'B/C')
same('ダンベルカール', '2.8 Dumbbell curl (supinating)', 'アームカール', 'B', 'R41, R45')
same('ケーブルカール', '2.8 Cable curl', 'アームカール', 'C', '')
r('インクラインダンベルカール', '2.8 Incline dumbbell curl',
  'bicepsLong 30, bicepsShort 26, brachialis 22, brachioradialis 17, forearmFlexors 5',
  'B', 'R41')
r('プリーチャーカール', '2.8 Preacher curl',
  'bicepsLong 21, bicepsShort 25, brachialis 27, brachioradialis 22, forearmFlexors 5',
  'B', 'R41, R53')
r('コンセントレーションカール', '2.8 Concentration curl',
  'bicepsLong 22, bicepsShort 27, brachialis 26, brachioradialis 20, forearmFlexors 5',
  'C', 'R45', 'B/C')
r('ハンマーカール', '2.8 Hammer curl',
  'brachialis 27, brachioradialis 25, bicepsLong 20, bicepsShort 18, forearmFlexors 5, forearmExtensors 5',
  'C', 'R42, R44, R45, R46, R47, R48, R41', 'B/C')
r('リバースカール', '2.8 Reverse (pronated) curl',
  'brachialis 30, brachioradialis 25, bicepsLong 14, bicepsShort 13, forearmExtensors 13, deltAnterior 5',
  'C', 'R42, R44, R46, R47', 'B/C')

// --- 2.9 腕（上腕三頭筋） ---
r('トライセプスプレスダウン', '2.9 Pushdown, bar (base)',
  'tricepsLong 38, tricepsLateral 31, tricepsMedial 31',
  'B', 'R54, R55')
same('ローププレスダウン', '2.9 Pushdown, rope', 'トライセプスプレスダウン', 'C', '')
r('トライセプスエクステンション', '2.9 Overhead extension (cable/DB)',
  'tricepsLong 48, tricepsLateral 26, tricepsMedial 26',
  'B', 'R54, R55', 'B（オーバーヘッドで長頭が大きいことは A）')
r('スカルクラッシャー', '2.9 Skull crusher (lying extension)',
  'tricepsLong 42, tricepsLateral 29, tricepsMedial 29',
  'C', 'R54, R56')
r('トライセプスキックバック', '2.9 Kickback',
  'tricepsLong 34, tricepsLateral 30, tricepsMedial 31, deltPosterior 5',
  'C', '')

// --- 2.10 脚（スクワット） ---
r('スクワット', '2.10 Back squat, high-bar, parallel or deeper (base)',
  'vastusLateralis 18, vastusMedialis 17, vastusIntermedius 17, gluteusMaximus 18, adductorMagnus 13, adductorsOther 5, erectorSpinae 7, soleus 5',
  'A', 'R58, R59, R60, R61, R64, R66', 'A（全体の傾向）/ B（数値）')
r('ローバースクワット', '2.10 Back squat, low-bar',
  'vastusLateralis 17, vastusMedialis 16, vastusIntermedius 16, gluteusMaximus 21, adductorMagnus 15, adductorsOther 5, erectorSpinae 10',
  'B', 'R71, R70')
r('フロントスクワット', '2.10 Front squat',
  'vastusLateralis 19, vastusMedialis 18, vastusIntermedius 18, gluteusMaximus 16, adductorMagnus 12, adductorsOther 5, erectorSpinae 6, soleus 6',
  'C', 'R72', 'B/C')
same('ゴブレットスクワット', '2.10 Goblet squat', 'フロントスクワット', 'C', '')
r('スミスマシンスクワット', '2.10 Smith-machine squat',
  'vastusLateralis 19, vastusMedialis 18, vastusIntermedius 18, gluteusMaximus 19, adductorMagnus 14, adductorsOther 6, erectorSpinae 6',
  'C', 'R73', 'B/C')
r('ハックスクワット', '2.10 Hack squat',
  'vastusLateralis 20, vastusMedialis 19, vastusIntermedius 19, gluteusMaximus 17, adductorMagnus 13, adductorsOther 6, soleus 6',
  'C', '')
same('ボックススクワット', '2.10 Box squat', 'ローバースクワット', 'C', '')
same('ポーズスクワット', '2.10 Pause squat', 'スクワット', 'C', '')
r('ワイドスクワット', '2.10 Wide-stance / sumo squat',
  'vastusLateralis 15, vastusMedialis 17, vastusIntermedius 15, gluteusMaximus 20, adductorMagnus 15, adductorsOther 10, erectorSpinae 8',
  'B', 'R68, R69, R70')
r('ブルガリアンスクワット', '2.10 Bulgarian split squat',
  'gluteusMaximus 24, vastusLateralis 16, vastusMedialis 16, vastusIntermedius 15, adductorMagnus 12, gluteusMedius 9, adductorsOther 8',
  'C', 'R74, R2', 'B/C')

// --- 2.11 脚（レッグプレスとレッグエクステンション） ---
r('レッグプレス', '2.11 Leg press (base; also 45° sled)',
  'gluteusMaximus 25, vastusLateralis 18, vastusMedialis 18, vastusIntermedius 18, adductorMagnus 15, adductorsOther 6',
  'B', 'R63, R64')
r('片足レッグプレス', '2.11 Leg press, single-leg',
  'gluteusMaximus 25, vastusLateralis 17, vastusMedialis 17, vastusIntermedius 17, adductorMagnus 13, gluteusMedius 6, adductorsOther 5',
  'C', 'R63')
r('レッグエクステンション', '2.11 Leg extension',
  'rectusFemoris 40, vastusLateralis 20, vastusMedialis 20, vastusIntermedius 20',
  'A', 'R63, R65, R64, R66, R67')

// --- 2.12 脚（レッグカール） ---
r('レッグカール', '2.12 Seated leg curl (base)',
  'semitendinosus 26, semimembranosus 22, bicepsFemorisLong 20, bicepsFemorisShort 17, gastrocMedial 5, gastrocLateral 5, adductorsOther 5',
  'B', 'R76, R32')
r('ライイングレッグカール', '2.12 Lying (prone) leg curl',
  'semitendinosus 24, semimembranosus 20, bicepsFemorisLong 18, bicepsFemorisShort 20, gastrocMedial 7, gastrocLateral 6, adductorsOther 5',
  'B', 'R76')
same('スタンディングレッグカール', '2.12 Standing (single-leg) leg curl', 'ライイングレッグカール', 'C', '')
r('ノルディックハムストリングカール', '2.12 Nordic hamstring curl',
  'semitendinosus 30, bicepsFemorisShort 22, semimembranosus 15, bicepsFemorisLong 10, adductorsOther 10, gastrocMedial 7, gastrocLateral 6',
  'B', 'R77, R78')

// --- 2.13 脚（ランジ、ヒップスラスト） ---
r('ランジ', '2.13 Forward lunge (base)',
  'gluteusMaximus 20, vastusLateralis 16, vastusMedialis 16, vastusIntermedius 15, gluteusMedius 9, adductorMagnus 9, adductorsOther 5, rectusFemoris 5, semimembranosus 5',
  'B', 'R75, R2')
r('バックランジ', '2.13 Reverse lunge',
  'gluteusMaximus 22, vastusLateralis 15, vastusMedialis 15, vastusIntermedius 14, gluteusMedius 9, adductorMagnus 10, adductorsOther 5, rectusFemoris 5, semimembranosus 5',
  'C', '')
r('ウォーキングランジ', '2.13 Walking lunge',
  'gluteusMaximus 21, vastusLateralis 17, vastusMedialis 17, vastusIntermedius 16, gluteusMedius 10, adductorMagnus 9, adductorsOther 5, semimembranosus 5',
  'C', 'R75', 'B/C')
r('サイドランジ', '2.13 Side (lateral) lunge',
  'gluteusMaximus 20, adductorMagnus 13, adductorsOther 12, vastusLateralis 15, vastusMedialis 16, vastusIntermedius 14, gluteusMedius 10',
  'C', '')
r('スプリットスクワット', '2.13 Split squat (static)',
  'gluteusMaximus 21, vastusLateralis 17, vastusMedialis 17, vastusIntermedius 16, adductorMagnus 11, gluteusMedius 8, adductorsOther 5, rectusFemoris 5',
  'C', 'R2, R75, R74', 'B/C')
r('ステップアップ', '2.13 Step-up',
  'gluteusMaximus 27, vastusLateralis 17, vastusMedialis 17, vastusIntermedius 15, gluteusMedius 12, adductorMagnus 7, adductorsOther 5',
  'B', 'R2')
r('ヒップスラスト', '2.13 Hip thrust (barbell)',
  'gluteusMaximus 50, adductorMagnus 10, gluteusMedius 8, bicepsFemorisLong 7, semimembranosus 5, semitendinosus 5, vastusLateralis 5, vastusMedialis 5, vastusIntermedius 5',
  'B', 'R62, R60, R61, R79', 'B（大臀筋が主であることは A）')

// --- 2.14 ふくらはぎ ---
r('カーフレイズ', '2.14 Standing calf raise (base)',
  'gastrocMedial 42, gastrocLateral 43, soleus 15',
  'B', 'R81, R82')
r('シーテッドカーフレイズ', '2.14 Seated calf raise',
  'soleus 70, gastrocMedial 15, gastrocLateral 15',
  'B', 'R81')

// --- 2.15 腹と体幹 ---
r('アブローラー', '2.15 Ab wheel rollout',
  'rectusAbdominis 45, obliquesExternal 18, obliquesInternal 15, lats 9, serratusAnterior 7, iliopsoas 6',
  'C', 'R83', 'B/C')
r('クランチ', '2.15 Crunch',
  'rectusAbdominis 65, obliquesExternal 18, obliquesInternal 12, iliopsoas 5',
  'B', 'R83')
r('ケーブルクランチ', '2.15 Cable crunch',
  'rectusAbdominis 62, obliquesExternal 18, obliquesInternal 13, iliopsoas 7',
  'C', '')
r('シットアップ', '2.15 Sit-up',
  'rectusAbdominis 45, obliquesExternal 13, obliquesInternal 10, iliopsoas 20, rectusFemoris 12',
  'B', 'R83, R84')
r('レッグレイズ', '2.15 Lying leg raise',
  'rectusAbdominis 30, obliquesExternal 10, obliquesInternal 7, iliopsoas 35, rectusFemoris 18',
  'B', 'R85, R84')
r('ハンギングレッグレイズ', '2.15 Hanging leg (knee) raise',
  'rectusAbdominis 38, obliquesExternal 15, obliquesInternal 12, iliopsoas 22, rectusFemoris 8, forearmFlexors 5',
  'B', 'R83, R85')
r('プランク', '2.15 Plank',
  'rectusAbdominis 40, obliquesExternal 22, obliquesInternal 18, serratusAnterior 7, deltAnterior 6, rectusFemoris 7',
  'C', '')
r('ロシアンツイスト', '2.15 Russian twist',
  'obliquesExternal 35, obliquesInternal 35, rectusAbdominis 20, iliopsoas 10',
  'C', '')

/** 辞書の種目名 → 研究にもとづく割合 */
export const EXERCISE_RESEARCH: ReadonlyMap<string, ExerciseResearch> = RESEARCH

/** 数えるときの重み。いちばん大きい割合の筋肉を 1 とし、ほかは 割合 ÷ いちばん大きい割合（小数 4 桁） */
export function researchWeights(research: ExerciseResearch): DetailedWeights {
  const entries = Object.entries(research.shares) as [DetailedMuscleId, number][]
  const max = Math.max(0, ...entries.map(([, v]) => v))
  const out: DetailedWeights = {}
  if (max <= 0) return out
  for (const [id, v] of entries) if (v > 0) out[id] = Math.round((v / max) * 1e4) / 1e4
  return out
}

/** 根拠の強さを画面に出す文（例: 'B/C'） */
export function confidenceLabel(research: ExerciseResearch): string {
  return research.confidenceText ?? research.confidence
}
