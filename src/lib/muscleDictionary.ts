// 種目名 → 使う筋肉の辞書と、名前からの推定。
// 種目を追加するときの候補と、利用者が紐付けを変えていない種目の集計に使う。
//
// 重み: 研究にもとづく割合（muscleShares.ts。docs/research/muscle-contribution.md の表）がある種目は、
// その割合から細かい筋肉ごとの重み（いちばん大きい筋肉 = 1、ほかは 割合 ÷ いちばん大きい割合）にする。
// 割合が無い種目は、部位の主に使う筋肉 = 1、補助で使う筋肉 = 0.5。

import { EXERCISE_RESEARCH, researchWeights, type ExerciseResearch } from './muscleShares'
import type { CoarseWeights, MuscleId, Weights } from './muscleTaxonomy'

const CODES: Record<string, MuscleId> = {
  cu: 'chestUpper',
  cl: 'chestLower',
  df: 'deltFront',
  ds: 'deltSide',
  dr: 'deltRear',
  tr: 'traps',
  la: 'lats',
  er: 'erectors',
  bi: 'biceps',
  tri: 'triceps',
  fo: 'forearms',
  ab: 'abs',
  ob: 'obliques',
  gl: 'glutes',
  qu: 'quads',
  ha: 'hams',
  ca: 'calves',
}

export interface DictionaryEntry {
  name: string
  bodyPart: string
  /** 数えるときの重み。研究の割合があればそこから（細かい筋肉）、なければ coarse と同じ */
  weights: Weights
  /** 部位の主 1 / 補助 0.5 による、おおまかな重み。研究の割合が無い種目と、名前の語で直すときに使う */
  coarse: CoarseWeights
  /** 研究にもとづく割合。無ければ undefined */
  research?: ExerciseResearch
  /** バリエーションとして分けた種目の、もとの種目（辞書の種目名）。部位とおおまかな重み、写真と解説はもとの種目のものを使う */
  base?: string
  /** 照合に使う名前（正規化済み）。先頭は name 自身 */
  keys: string[]
}

/** 表記のゆれをならす: 全角半角、大文字小文字、ひらがな → カタカナ、空白や記号を除く */
export function normalizeName(name: string): string {
  return name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/[\s・･\-‐−_/()[\]「」、,.&＆+]/g, '')
}

function weightsOf(main: string, sub: string): CoarseWeights {
  const weights: CoarseWeights = {}
  for (const code of sub.split(' ').filter(Boolean)) weights[CODES[code]] = 0.5
  for (const code of main.split(' ').filter(Boolean)) weights[CODES[code]] = 1
  return weights
}

type RawEntry = { name: string; bodyPart?: string; coarse?: CoarseWeights; base?: string; keys: string[] }

/** d(名前, 部位, 主に使う筋肉, 補助の筋肉, 別名) */
const d = (name: string, bodyPart: string, main: string, sub = '', aliases: string[] = []): RawEntry => ({
  name,
  bodyPart,
  coarse: weightsOf(main, sub),
  keys: [name, ...aliases].map(normalizeName),
})

/**
 * v(名前, もとの種目, 別名): 研究の割合が違うので分けたバリエーション。
 * 部位とおおまかな重みは、もとの種目と同じにする（研究の割合は muscleShares.ts の、この名前の行）。
 */
const v = (name: string, base: string, aliases: string[] = []): RawEntry => ({
  name,
  base,
  keys: [name, ...aliases].map(normalizeName),
})

const RAW: RawEntry[] = [
  // --- 胸 ---
  d('ベンチプレス', '胸', 'cl', 'cu df tri', ['バーベルベンチプレス', 'ベンチ', 'bench press', 'フラットベンチプレス']),
  d('インクラインベンチプレス', '胸', 'cu', 'cl df tri', ['インクラインプレス', 'インクラインバーベルプレス', 'incline bench']),
  d('デクラインベンチプレス', '胸', 'cl', 'tri df', ['デクラインプレス']),
  d('ダンベルプレス', '胸', 'cl', 'cu df tri', ['ダンベルベンチプレス', 'ダンベルベンチ', 'フラットダンベルプレス']),
  d('インクラインダンベルプレス', '胸', 'cu', 'cl df tri', ['インクラインダンベルベンチプレス']),
  d('デクラインダンベルプレス', '胸', 'cl', 'tri df'),
  d('スミスマシンベンチプレス', '胸', 'cl', 'cu df tri', ['スミスベンチプレス', 'スミスベンチ', 'スミスプレス']),
  d('スミスマシンインクラインプレス', '胸', 'cu', 'cl df tri', ['スミスインクラインプレス', 'スミスインクラインベンチプレス', 'スミスインクライン']),
  d('チェストプレス', '胸', 'cl', 'cu df tri', ['マシンチェストプレス', 'チェストプレスマシン', 'シーテッドチェストプレス', 'chest press']),
  d('インクラインチェストプレス', '胸', 'cu', 'cl df tri', ['インクラインマシンプレス', 'インクラインプレスマシン']),
  d('チェストフライ', '胸', 'cl', 'cu df', ['ペックフライ', 'ペックデック', 'ペクトラルフライ', 'バタフライ', 'バタフライマシン', 'マシンフライ', 'フライマシン', 'ペクトラル']),
  d('ダンベルフライ', '胸', 'cl', 'cu df', ['フラットダンベルフライ']),
  d('インクラインダンベルフライ', '胸', 'cu', 'cl df', ['インクラインフライ']),
  d('ケーブルクロスオーバー', '胸', 'cl', 'cu df', ['ケーブルフライ', 'クロスオーバー', 'ケーブルクロス', 'ハイケーブルクロスオーバー']),
  d('ローケーブルクロスオーバー', '胸', 'cu', 'cl df', ['ローケーブルフライ', 'ロープーリーフライ', 'ケーブルアッパーフライ']),
  d('ディップス', '胸', 'cl tri', 'df', ['ディップ', 'チェストディップス', 'dips', '加重ディップス']),
  d('腕立て伏せ', '胸', 'cl', 'cu df tri ab', ['プッシュアップ', '腕立て', 'うでたて', 'push up', 'ワイドプッシュアップ']),
  d('デクラインプッシュアップ', '胸', 'cu', 'cl df tri ab', ['足上げ腕立て伏せ', '足上げ腕立て']),
  d('インクラインプッシュアップ', '胸', 'cl', 'tri df', ['膝つき腕立て伏せ', '膝つき腕立て']),
  d('ダンベルプルオーバー', '胸', 'la cl', 'tri', ['プルオーバー', 'バーベルプルオーバー']),

  // --- 背中 ---
  d('デッドリフト', '背中', 'ha gl er', 'tr la fo', ['バーベルデッドリフト', 'deadlift', 'コンベンショナルデッドリフト', 'デフィシットデッドリフト']),
  v('トラップバーデッドリフト', 'デッドリフト', ['ヘックスバーデッドリフト']),
  d('スモウデッドリフト', '背中', 'gl qu ha', 'er tr fo', ['相撲デッドリフト', 'ワイドデッドリフト', 'ワイドスタンスデッドリフト']),
  d('ハーフデッドリフト', '背中', 'er tr', 'gl ha la fo', ['ラックプル', 'トップサイドデッドリフト', 'ブロックプル']),
  d('懸垂', '背中', 'la', 'bi dr fo', ['チンニング', 'プルアップ', 'pull up', 'ワイドグリップチンニング', '加重懸垂']),
  v('アシスト懸垂', '懸垂', ['アシストチンニング']),
  d('逆手懸垂', '背中', 'la bi', 'dr fo', ['チンアップ', 'chin up', 'リバースグリップチンニング', 'アンダーグリップチンニング']),
  d('ラットプルダウン', '背中', 'la', 'bi dr', ['ラットプル', 'プルダウン', 'フロントプルダウン', 'ワイドグリッププルダウン', 'lat pulldown', 'ラットマシン']),
  v('ナローグリッププルダウン', 'ラットプルダウン', ['パラレルグリッププルダウン']),
  d('ビハインドネックプルダウン', '背中', 'la', 'bi dr tr', ['バックプルダウン', 'ビハインドネックラットプルダウン']),
  d('リバースグリップラットプルダウン', '背中', 'la bi', 'dr', ['リバースグリッププルダウン', 'アンダーグリッププルダウン', '逆手ラットプルダウン']),
  d('ベントオーバーロウ', '背中', 'la tr', 'dr bi er', ['ベントオーバーロー', 'ベントオーバーローイング', 'バーベルロウ', 'バーベルロー', 'ベントロー', 'ベントロウ', 'bent over row']),
  v('ペンドレイロウ', 'ベントオーバーロウ', ['ペンドレーロウ']),
  d('ワンハンドダンベルロウ', '背中', 'la', 'tr dr bi', ['ワンハンドロウ', 'ワンハンドロー', 'ワンハンドローイング', 'ダンベルロウ', 'ダンベルロー', 'ダンベルローイング', 'ワンハンドダンベルロー']),
  d('シーテッドロウ', '背中', 'la tr', 'dr bi', ['シーテッドロー', 'シーテッドローイング', 'ケーブルロウ', 'ケーブルロー', 'ケーブルローイング', 'ロープーリー', 'ロープーリーロウ', 'ローロー', 'seated row']),
  d('マシンロウ', '背中', 'la tr', 'dr bi', ['マシンロー', 'マシンローイング', 'ローイングマシン', 'ハンマーロウ', 'ハンマーストレングスロウ', 'チェストサポーテッドロウ', 'チェストサポートロウ', 'ローイング']),
  d('Tバーロウ', '背中', 'la tr', 'dr bi er', ['tバーロー', 'tバーローイング', 'tバー']),
  d('インバーテッドロウ', '背中', 'la tr', 'dr bi', ['インバーテッドロー', '斜め懸垂', 'ななめ懸垂', 'オーストラリアンプルアップ']),
  d('ストレートアームプルダウン', '背中', 'la', 'tri', ['ケーブルプルオーバー', 'ストレートアームプルオーバー', 'プルオーバーマシン']),
  d('シュラッグ', '背中', 'tr', 'fo', ['ダンベルシュラッグ', 'バーベルシュラッグ', 'スミスシュラッグ', 'shrug']),
  d('バックエクステンション', '背中', 'er', 'gl ha', ['背筋', 'ハイパーエクステンション', 'バックエクステンションマシン', '45度バックエクステンション', 'ローワーバック']),
  d('グッドモーニング', '背中', 'ha er', 'gl'),
  d('フェイスプル', '肩', 'dr tr', '', ['フェースプル', 'face pull']),

  // --- 肩 ---
  d('ショルダープレス', '肩', 'df', 'ds tri', ['オーバーヘッドプレス', 'ohp', 'ミリタリープレス', 'バーベルショルダープレス', 'フロントプレス', 'スタンディングプレス', 'shoulder press']),
  d('ダンベルショルダープレス', '肩', 'df', 'ds tri', ['シーテッドダンベルプレス', 'ダンベルオーバーヘッドプレス']),
  d('マシンショルダープレス', '肩', 'df', 'ds tri', ['ショルダープレスマシン', 'スミスショルダープレス', 'スミスマシンショルダープレス']),
  d('アーノルドプレス', '肩', 'df ds', 'tri'),
  d('バックプレス', '肩', 'ds df', 'tri tr', ['ビハインドネックプレス']),
  d('サイドレイズ', '肩', 'ds', 'tr', ['ラテラルレイズ', 'サイドラテラルレイズ', 'サイドラテラル', 'ダンベルサイドレイズ', 'lateral raise']),
  v('ケーブルサイドレイズ', 'サイドレイズ'),
  v('マシンサイドレイズ', 'サイドレイズ', ['サイドレイズマシン']),
  v('インクラインサイドレイズ', 'サイドレイズ'),
  d('フロントレイズ', '肩', 'df', 'ds cu', ['ダンベルフロントレイズ', 'バーベルフロントレイズ', 'ケーブルフロントレイズ', 'プレートフロントレイズ']),
  d('リアレイズ', '肩', 'dr', 'tr', ['リアデルトレイズ', 'リアラテラルレイズ', 'ベントオーバーラテラルレイズ', 'ベントオーバーサイドレイズ', 'ダンベルリアレイズ', 'リアラテラル']),
  d('リアデルトフライ', '肩', 'dr', 'tr', ['リアデルト', 'リアフライ', 'リバースフライ', 'リバースペックフライ', 'リバースペックデック', 'リバースバタフライ', 'ケーブルリアフライ', 'リアデルトマシン']),
  d('アップライトロウ', '肩', 'ds tr', 'df bi', ['アップライトロー', 'アップライトローイング', 'upright row']),
  d('パイクプッシュアップ', '肩', 'df', 'ds tri cu', ['ハンドスタンドプッシュアップ', '逆立ち腕立て伏せ', '逆立ち腕立て', 'パイクプレス']),

  // --- 腕 ---
  d('アームカール', '腕', 'bi', 'fo', ['バーベルカール', 'バイセップスカール', 'バイセップカール', 'カール', 'アームカールマシン', 'マシンカール', 'スタンディングカール', 'biceps curl']),
  d('ダンベルカール', '腕', 'bi', 'fo', ['ダンベルアームカール', 'オルタネイトカール', 'オルタネイトダンベルカール', 'スピネイトカール']),
  d('EZバーカール', '腕', 'bi', 'fo', ['イージーバーカール', 'ezカール', 'wバーカール']),
  d('ハンマーカール', '腕', 'bi fo', '', ['ダンベルハンマーカール', 'ロープハンマーカール', 'クロスボディカール']),
  d('インクラインダンベルカール', '腕', 'bi', 'fo', ['インクラインカール', 'インクラインアームカール']),
  d('プリーチャーカール', '腕', 'bi', 'fo', ['プリチャーカール', 'スコットカール', 'プリーチャーカールマシン']),
  d('コンセントレーションカール', '腕', 'bi', 'fo'),
  d('ケーブルカール', '腕', 'bi', 'fo', ['ケーブルアームカール', 'ベイシアンカール', 'ドラッグカール', 'スパイダーカール']),
  d('リバースカール', '腕', 'fo', 'bi', ['リバースアームカール', 'リバースバーベルカール']),
  d('リストカール', '腕', 'fo', '', ['リバースリストカール', 'リストエクステンション', 'リストローラー']),
  d('グリッパー', '腕', 'fo', '', ['ハンドグリップ', 'ハンドグリッパー']),
  d('トライセプスプレスダウン', '腕', 'tri', '', ['プレスダウン', 'プッシュダウン', 'トライセプスプッシュダウン', 'トライセッププッシュダウン', 'ケーブルプレスダウン', 'ケーブルプッシュダウン', 'pushdown']),
  v('ローププレスダウン', 'トライセプスプレスダウン', ['ローププッシュダウン']),
  d('トライセプスエクステンション', '腕', 'tri', '', ['トライセップスエクステンション', 'フレンチプレス', 'オーバーヘッドエクステンション', 'オーバーヘッドトライセプスエクステンション', 'ダンベルトライセプスエクステンション', 'ケーブルトライセプスエクステンション', 'トライセプスエクステンションマシン', 'ワンハンドフレンチプレス']),
  d('スカルクラッシャー', '腕', 'tri', '', ['ライイングトライセプスエクステンション', 'ライイングエクステンション', 'ライイングフレンチプレス']),
  d('トライセプスキックバック', '腕', 'tri', 'dr', ['キックバック', 'ダンベルキックバック']),
  d('ナローベンチプレス', '腕', 'tri', 'cl df', ['ナローベンチ', 'クローズグリップベンチプレス', 'ナローグリップベンチプレス', 'クローズグリップベンチ']),
  d('ナロープッシュアップ', '腕', 'tri', 'cl df', ['ダイヤモンドプッシュアップ', 'ナロー腕立て伏せ', 'ナロー腕立て']),
  d('リバースプッシュアップ', '腕', 'tri', 'df cl', ['ベンチディップス', 'ベンチディップ', 'トライセプスディップス']),
  d('ディップスマシン', '腕', 'tri', 'cl df', ['マシンディップス', 'シーテッドディップス', 'ディップマシン']),

  // --- 脚 ---
  d('スクワット', '脚', 'qu gl', 'ha er', ['バーベルスクワット', 'バックスクワット', 'フルスクワット', 'ハーフスクワット', 'パラレルスクワット', 'ハイバースクワット', 'squat']),
  v('ローバースクワット', 'スクワット'),
  v('ボックススクワット', 'スクワット'),
  v('ポーズスクワット', 'スクワット', ['ポーズドスクワット']),
  d('フロントスクワット', '脚', 'qu', 'gl er ab'),
  d('スミスマシンスクワット', '脚', 'qu gl', 'ha', ['スミススクワット']),
  d('ハックスクワット', '脚', 'qu', 'gl ha', ['ハックスクワットマシン', 'ペンデュラムスクワット', 'vスクワット']),
  d('ゴブレットスクワット', '脚', 'qu gl', 'ha ab', ['ダンベルスクワット', 'ケトルベルスクワット']),
  d('自重スクワット', '脚', 'qu gl', 'ha', ['エアスクワット', 'ノーマルスクワット']),
  d('ワイドスクワット', '脚', 'qu gl', 'ha', ['スモウスクワット', '相撲スクワット', 'ワイドスタンススクワット']),
  d('ブルガリアンスクワット', '脚', 'qu gl', 'ha', ['ブルガリアン', 'ブルガリアンスプリットスクワット']),
  v('スプリットスクワット', 'ブルガリアンスクワット'),
  d('ランジ', '脚', 'qu gl', 'ha', ['フォワードランジ', 'フロントランジ', 'ダンベルランジ', 'バーベルランジ', 'lunge']),
  v('バックランジ', 'ランジ', ['リバースランジ']),
  v('ウォーキングランジ', 'ランジ'),
  v('サイドランジ', 'ランジ'),
  d('ピストルスクワット', '脚', 'qu gl', 'ha', ['片足スクワット', 'シシースクワット']),
  d('ジャンプスクワット', '脚', 'qu gl', 'ha ca', ['スクワットジャンプ', 'ボックスジャンプ']),
  d('ステップアップ', '脚', 'qu gl', 'ha ca', ['踏み台昇降']),
  d('レッグプレス', '脚', 'qu', 'gl ha', ['レッグプレスマシン', '45度レッグプレス', 'シーテッドレッグプレス', 'leg press']),
  v('片足レッグプレス', 'レッグプレス', ['シングルレッグプレス']),
  d('レッグエクステンション', '脚', 'qu', '', ['レッグエクステンションマシン', 'leg extension']),
  d('レッグカール', '脚', 'ha', '', ['シーテッドレッグカール', 'レッグカールマシン', 'leg curl']),
  v('ライイングレッグカール', 'レッグカール', ['プローンレッグカール']),
  v('スタンディングレッグカール', 'レッグカール'),
  d('ルーマニアンデッドリフト', '脚', 'ha gl', 'er fo', ['rdl', 'ルーマニアン', 'スティッフレッグドデッドリフト', 'スティッフレッグデッドリフト', 'スティフレッグデッドリフト', 'ダンベルデッドリフト', 'ダンベルルーマニアンデッドリフト']),
  d('ノルディックハムストリングカール', '脚', 'ha', 'gl', ['ノルディック', 'ノルディックハム', 'グルートハムレイズ', 'ghr']),
  d('ヒップスラスト', '脚', 'gl', 'ha qu', ['バーベルヒップスラスト', 'ヒップスラスター', 'ヒップスラストマシン', 'hip thrust']),
  d('グルートブリッジ', '脚', 'gl', 'ha', ['ヒップリフト', 'ヒップブリッジ', 'お尻上げ']),
  d('グルートキックバック', '脚', 'gl', 'ha', ['ヒップキックバック', 'ケーブルキックバック', 'ドンキーキック', 'グルートマシン', 'ヒップエクステンション']),
  d('ヒップアブダクション', '脚', 'gl', '', ['アブダクション', 'アブダクター', 'アウターサイ', 'アブダクションマシン']),
  // 内転筋は集計の対象にないので、紐付けなし
  d('ヒップアダクション', '脚', '', '', ['アダクション', 'アダクター', 'インナーサイ', 'アダクションマシン']),
  d('カーフレイズ', '脚', 'ca', '', ['スタンディングカーフレイズ', 'ドンキーカーフレイズ', 'カーフ', 'カーフレイズマシン', 'カーフプレス', 'calf raise']),
  v('シーテッドカーフレイズ', 'カーフレイズ'),
  d('ケトルベルスイング', '脚', 'gl ha', 'er df ab', ['スイング', 'スウィング', 'ケトルベルスウィング']),
  d('パワークリーン', '脚', 'gl qu ha tr', 'er df ca fo', ['クリーン', 'ハングクリーン', 'クリーンアンドジャーク', 'ハイクリーン']),
  d('スナッチ', '脚', 'gl qu ha tr', 'er df ds fo', ['パワースナッチ', 'ハングスナッチ']),
  d('スラスター', '脚', 'qu gl df', 'tri ha ab'),
  d('バーピー', '脚', 'qu cl', 'gl df tri ab', ['バーピージャンプ', 'バーピーズ']),
  d('ファーマーズウォーク', '腕', 'fo tr', 'ab', ['ファーマーズキャリー', 'ファーマーウォーク']),

  // --- 腹 ---
  d('クランチ', '腹', 'ab', '', ['腹筋', 'アブドミナルクランチ', 'アブクランチ', 'アブドミナル', 'アブドミナルマシン', 'アブベンチ', 'crunch']),
  d('シットアップ', '腹', 'ab', 'ob', ['上体起こし', 'デクラインシットアップ', 'sit up']),
  d('ケーブルクランチ', '腹', 'ab', 'ob', ['ロープクランチ']),
  d('レッグレイズ', '腹', 'ab', 'ob', ['ライイングレッグレイズ', 'リバースクランチ', '足上げ腹筋']),
  v('ハンギングレッグレイズ', 'レッグレイズ', ['ニーレイズ', 'ハンギングニーレイズ', 'キャプテンチェア', 'トーズトゥバー']),
  d('アブローラー', '腹', 'ab', 'ob la', ['腹筋ローラー', 'コロコロ', 'アブホイール', '立ちコロ', '膝コロ', 'ab roller']),
  d('プランク', '腹', 'ab', 'ob', ['フロントプランク', 'フロントブリッジ', 'plank']),
  d('サイドプランク', '腹', 'ob', 'ab', ['サイドブリッジ']),
  d('ロシアンツイスト', '腹', 'ob', 'ab', ['ツイスト', 'トルソーローテーション', 'トーソローテーション', 'ロータリートーソ', 'ツイストクランチ']),
  d('サイドベント', '腹', 'ob', '', ['サイドクランチ', 'ダンベルサイドベント']),
  d('バイシクルクランチ', '腹', 'ab ob', '', ['自転車こぎ']),
  d('Vシットアップ', '腹', 'ab', 'ob', ['vアップ', 'vシット', 'ジャックナイフ']),
  d('ドラゴンフラッグ', '腹', 'ab', 'ob la'),
  d('マウンテンクライマー', '腹', 'ab', 'ob df qu'),
  d('ウッドチョップ', '腹', 'ob', 'ab df', ['ウッドチョッパー', 'ケーブルウッドチョップ', 'ケーブルツイスト']),
]

function finish(raw: RawEntry[]): DictionaryEntry[] {
  const byName = new Map(raw.map((e) => [e.name, e]))
  return raw.map((e) => {
    const base = e.base ? byName.get(e.base) : undefined
    if (e.base && !base?.coarse) throw new Error(`もとの種目が無い: ${e.base}`)
    const bodyPart = e.bodyPart ?? base!.bodyPart!
    const coarse = e.coarse ?? base!.coarse!
    const research = EXERCISE_RESEARCH.get(e.name)
    return {
      name: e.name,
      bodyPart,
      weights: research ? researchWeights(research) : coarse,
      coarse,
      ...(research ? { research } : {}),
      ...(e.base ? { base: e.base } : {}),
      keys: e.keys,
    }
  })
}

export const DICTIONARY: DictionaryEntry[] = finish(RAW)

/** 辞書にも名前の決まりにも当たらないときの、部位からのおおまかな割り当て */
const BY_BODY_PART: Record<string, CoarseWeights> = {
  胸: weightsOf('cl', 'cu'),
  背中: weightsOf('la', 'tr'),
  脚: weightsOf('qu', 'gl ha'),
  肩: weightsOf('ds', 'df'),
  腕: weightsOf('', 'bi tri'),
  腹: weightsOf('ab', ''),
}

/** 辞書に無い名前を、含まれる語から推定する。上から順に試す */
function byKeyword(key: string, bodyPart: string): CoarseWeights | null {
  const has = (...words: string[]) => words.some((w) => key.includes(normalizeName(w)))
  if (has('カール')) {
    if (has('レッグ', 'ハム')) return weightsOf('ha', '')
    if (has('リスト')) return weightsOf('fo', '')
    return weightsOf('bi', 'fo')
  }
  if (has('フライ')) {
    if (has('リア', 'リバース')) return weightsOf('dr', 'tr')
    return has('インクライン') ? weightsOf('cu', 'cl df') : weightsOf('cl', 'cu df')
  }
  if (has('プルダウン', '懸垂', 'チンニング', 'プルアップ')) return weightsOf('la', 'bi dr')
  if (has('ローイング') || /(ロウ|ロー)$/.test(key)) return weightsOf('la tr', 'dr bi')
  if (has('レイズ')) {
    if (has('カーフ')) return weightsOf('ca', '')
    if (has('レッグ', 'ニー')) return weightsOf('ab', 'ob')
    if (has('フロント')) return weightsOf('df', 'ds')
    if (has('リア')) return weightsOf('dr', 'tr')
    return weightsOf('ds', 'tr')
  }
  if (has('スクワット', 'ランジ')) return weightsOf('qu gl', 'ha')
  if (has('デッドリフト')) return weightsOf('ha gl er', 'tr fo')
  if (has('プッシュアップ', '腕立て')) return weightsOf('cl', 'cu df tri')
  if (has('プレス')) {
    if (has('ショルダー', 'オーバーヘッド', 'ミリタリー') || bodyPart === '肩') return weightsOf('df', 'ds tri')
    if (has('レッグ') || bodyPart === '脚') return weightsOf('qu', 'gl ha')
    if (bodyPart === '腕') return weightsOf('tri', 'cl df')
    return has('インクライン') ? weightsOf('cu', 'cl df tri') : weightsOf('cl', 'cu df tri')
  }
  if (has('エクステンション')) {
    if (has('レッグ') || bodyPart === '脚') return weightsOf('qu', '')
    if (has('バック', 'ハイパー') || bodyPart === '背中') return weightsOf('er', 'gl ha')
    return weightsOf('tri', '')
  }
  if (has('クランチ', 'シットアップ', '腹筋')) return weightsOf('ab', 'ob')
  if (has('ツイスト', 'サイドベント', 'ローテーション')) return weightsOf('ob', 'ab')
  if (has('プランク')) return weightsOf('ab', 'ob')
  if (has('シュラッグ')) return weightsOf('tr', 'fo')
  if (has('プルオーバー')) return weightsOf('la', 'cl tri')
  if (has('キックバック')) return bodyPart === '脚' ? weightsOf('gl', 'ha') : weightsOf('tri', '')
  if (has('ヒップ', 'グルート', '臀', 'お尻')) return weightsOf('gl', 'ha')
  if (has('カーフ', 'ふくらはぎ')) return weightsOf('ca', '')
  if (has('ディップ')) return weightsOf('cl tri', 'df')
  return null
}

/**
 * 名前に付いた語で、辞書の割り当てを少し直す（例: 辞書に無い「インクライン ケーブルフライ」）。
 * 研究の割合は、その種目そのもの（辞書の名前と別名）についてのものなので、語で直すときは使わず、
 * おおまかな重みを直して返す。直さないときは、研究の割合があればそれを使う。
 */
function adjust(entry: DictionaryEntry, key: string): { weights: Weights; research?: ExerciseResearch } {
  const weights = { ...entry.coarse }
  const chest = weights.chestLower === 1 || weights.chestUpper === 1
  const incline = chest && key.includes('インクライン') && !entry.keys[0].includes('インクライン')
  const decline = chest && key.includes('デクライン') && !entry.keys[0].includes('デクライン')
  if (!incline && !decline) return entry.research ? { weights: entry.weights, research: entry.research } : { weights: entry.weights }
  if (incline) {
    weights.chestUpper = 1
    weights.chestLower = 0.5
  }
  if (decline) {
    weights.chestLower = 1
    delete weights.chestUpper
  }
  return { weights }
}

export type SuggestionSource =
  | { kind: 'dictionary'; name: string; bodyPart: string }
  | { kind: 'keyword' }
  | { kind: 'bodyPart' }
  | { kind: 'none' }

export interface Suggestion {
  weights: Weights
  source: SuggestionSource
  /** 重みが研究にもとづく割合から来ているとき、その割合と根拠 */
  research?: ExerciseResearch
}

/** 候補の出どころを、画面に出す文にする */
export function sourceLabel(source: SuggestionSource, bodyPart: string): string {
  if (source.kind === 'dictionary') return `辞書の「${source.name}」から`
  if (source.kind === 'keyword') return '名前に含まれる語から推定'
  if (source.kind === 'bodyPart') return `部位（${bodyPart}）からのおおまかな割り当て`
  return '候補なし（下から選んでください）'
}

/** 辞書の中で、名前にいちばんよく合う種目。完全一致がなければ、名前に含まれるいちばん長い別名で選ぶ */
function lookup(key: string): DictionaryEntry | null {
  let best: DictionaryEntry | null = null
  let bestLength = 0
  for (const entry of DICTIONARY) {
    for (const k of entry.keys) {
      if (k === key) return entry
      if (k.length >= 2 && k.length > bestLength && key.includes(k)) {
        best = entry
        bestLength = k.length
      }
    }
  }
  return best
}

const cache = new Map<string, Suggestion>()

/** 種目名（と部位）から、使う筋肉の候補を出す */
export function suggestMuscles(exercise: { name: string; bodyPart: string }): Suggestion {
  const cacheKey = `${exercise.bodyPart}\n${exercise.name}`
  const cached = cache.get(cacheKey)
  if (cached) return cached

  const key = normalizeName(exercise.name)
  const entry = key ? lookup(key) : null
  const keyword = entry ? null : byKeyword(key, exercise.bodyPart)
  const result: Suggestion = entry
    ? { ...adjust(entry, key), source: { kind: 'dictionary', name: entry.name, bodyPart: entry.bodyPart } }
    : keyword
      ? { weights: keyword, source: { kind: 'keyword' } }
      : exercise.bodyPart in BY_BODY_PART
        ? { weights: BY_BODY_PART[exercise.bodyPart], source: { kind: 'bodyPart' } }
        : { weights: {}, source: { kind: 'none' } }
  cache.set(cacheKey, result)
  return result
}

/** 入力中の文字から、辞書の種目名を探す（種目を追加するときの入力補助） */
export function searchDictionary(query: string, limit = 6): DictionaryEntry[] {
  const key = normalizeName(query)
  if (key.length < 2) return []
  const scored: { entry: DictionaryEntry; score: number }[] = []
  for (const entry of DICTIONARY) {
    let score = 0
    for (const k of entry.keys) {
      if (k === key) score = Math.max(score, 3)
      else if (k.startsWith(key)) score = Math.max(score, 2)
      else if (k.includes(key)) score = Math.max(score, 1)
    }
    if (score > 0) scored.push({ entry, score })
  }
  return scored
    .sort((a, b) => b.score - a.score || a.entry.name.length - b.entry.name.length)
    .slice(0, limit)
    .map((s) => s.entry)
}
