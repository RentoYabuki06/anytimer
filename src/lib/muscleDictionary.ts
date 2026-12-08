// 種目名 → 使う筋肉の辞書と、名前からの推定。
// 種目を追加するときの候補と、利用者が紐付けを変えていない種目の集計に使う。
//
// 重み: 研究にもとづく割合（muscleShares.ts。docs/research/muscle-contribution.md の表）がある種目は、
// その割合から細かい筋肉ごとの重み（いちばん大きい筋肉 = 1、ほかは 割合 ÷ いちばん大きい割合）にする。
// 割合が無い種目は、部位の主に使う筋肉 = 1、補助で使う筋肉 = 0.5。
//
// 英語・中国語で打った名前（「Hammer Curl」「锤式弯举」）でも引けるように、種目名とファミリー名の訳
// （src/i18n/data/names.<lang>.ts）を照合の名前に足す。訳のデータは何も import しないので、ここから読んでも循環しない。

import { NAMES as NAMES_EN } from '../i18n/data/names.en'
import { NAMES as NAMES_ZH } from '../i18n/data/names.zh'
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
  /** 照合に使う名前（正規化済み）。先頭は name 自身。日本語の別名のあとに、訳した名前（英語・中国語）が続く */
  keys: string[]
}

/** 表記のゆれをならす: 全角半角、大文字小文字、ひらがな → カタカナ、空白や記号（英語の ' も）を除く */
export function normalizeName(name: string): string {
  return name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/[\s・･\-‐−_/()[\]「」、,.&＆+'’]/g, '')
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

/**
 * 訳した名前を、その日本語の名前（辞書の名前か別名。プリセットの名前は別名のこともある）が当たる種目の
 * 照合の名前に足す。日本語の名前がどの種目にも当たらない訳（「フライ」などのファミリー名）は足さない。
 */
function withTranslatedKeys(entries: DictionaryEntry[]): DictionaryEntry[] {
  const byKey = new Map<string, DictionaryEntry>()
  for (const e of entries) for (const k of e.keys) if (!byKey.has(k)) byKey.set(k, e)
  const extra = new Map<DictionaryEntry, string[]>()
  for (const table of [NAMES_EN, NAMES_ZH]) {
    for (const [ja, translated] of [...Object.entries(table.exercise), ...Object.entries(table.family)]) {
      const entry = byKey.get(normalizeName(ja))
      const key = normalizeName(translated)
      if (!entry || !key || entry.keys.includes(key)) continue
      const list = extra.get(entry) ?? []
      if (!list.includes(key)) list.push(key)
      extra.set(entry, list)
    }
  }
  return entries.map((e) => (extra.has(e) ? { ...e, keys: [...e.keys, ...extra.get(e)!] } : e))
}

export const DICTIONARY: DictionaryEntry[] = withTranslatedKeys(finish(RAW))

/** 辞書にも名前の決まりにも当たらないときの、部位からのおおまかな割り当て */
const BY_BODY_PART: Record<string, CoarseWeights> = {
  胸: weightsOf('cl', 'cu'),
  背中: weightsOf('la', 'tr'),
  脚: weightsOf('qu', 'gl ha'),
  肩: weightsOf('ds', 'df'),
  腕: weightsOf('', 'bi tri'),
  腹: weightsOf('ab', ''),
}

/**
 * 辞書に無い名前を、含まれる語から推定する。上から順に試す。
 * 日本語の語のあとに英語・中国語（簡体字）の語を並べる。中国語は日本語の名前に出てこない字の語だけにする
 * （「屈伸」「腿」「背」のように日本語でも使う語を足すと、日本語の名前の推定が変わる）。
 */
function byKeyword(key: string, bodyPart: string): CoarseWeights | null {
  const has = (...words: string[]) => words.some((w) => key.includes(normalizeName(w)))
  const incline = () => has('インクライン', 'incline', '上斜')
  if (has('カール', 'curl', '弯举')) {
    if (has('レッグ', 'ハム', 'leg', 'hamstring', '腿弯举')) return weightsOf('ha', '')
    if (has('リスト', 'wrist', '腕弯举')) return weightsOf('fo', '')
    return weightsOf('bi', 'fo')
  }
  if (has('フライ', 'fly', 'flye', '飞鸟', '夹胸')) {
    if (has('リア', 'リバース', 'rear', 'reverse', '反向', '俯身')) return weightsOf('dr', 'tr')
    return incline() ? weightsOf('cu', 'cl df') : weightsOf('cl', 'cu df')
  }
  if (has('プルダウン', '懸垂', 'チンニング', 'プルアップ', 'pulldown', 'pullup', 'chinup', '下拉', '引体')) {
    return weightsOf('la', 'bi dr')
  }
  if (has('ローイング', 'rowing', '划船') || /(ロウ|ロー|row)$/.test(key)) return weightsOf('la tr', 'dr bi')
  if (has('レイズ', 'raise', '平举', '提踵', '举腿')) {
    if (has('カーフ', 'calf', '提踵')) return weightsOf('ca', '')
    if (has('レッグ', 'ニー', 'leg', 'knee', '举腿')) return weightsOf('ab', 'ob')
    if (has('フロント', 'front', '前平举')) return weightsOf('df', 'ds')
    if (has('リア', 'rear', '俯身')) return weightsOf('dr', 'tr')
    return weightsOf('ds', 'tr')
  }
  if (has('スクワット', 'ランジ', 'squat', 'lunge', '蹲')) return weightsOf('qu gl', 'ha')
  if (has('デッドリフト', 'deadlift', '硬拉')) return weightsOf('ha gl er', 'tr fo')
  if (has('プッシュアップ', '腕立て', 'pushup', '俯卧撑')) return weightsOf('cl', 'cu df tri')
  if (has('プレス', 'press', '卧推', '推胸', '肩推', '推举', '腿举')) {
    if (has('ショルダー', 'オーバーヘッド', 'ミリタリー', 'shoulder', 'overhead', 'military', '肩推', '推举') || bodyPart === '肩') {
      return weightsOf('df', 'ds tri')
    }
    if (has('レッグ', 'leg', '腿举') || bodyPart === '脚') return weightsOf('qu', 'gl ha')
    if (bodyPart === '腕') return weightsOf('tri', 'cl df')
    return incline() ? weightsOf('cu', 'cl df tri') : weightsOf('cl', 'cu df tri')
  }
  if (has('エクステンション', 'extension', '臂屈伸', '腿屈伸', '挺身')) {
    if (has('レッグ', 'leg', '腿屈伸') || bodyPart === '脚') return weightsOf('qu', '')
    if (has('バック', 'ハイパー', 'back', 'hyper', '挺身') || bodyPart === '背中') return weightsOf('er', 'gl ha')
    return weightsOf('tri', '')
  }
  if (has('クランチ', 'シットアップ', '腹筋', 'crunch', 'situp', '卷腹', '仰卧起坐', '腹肌')) return weightsOf('ab', 'ob')
  if (has('ツイスト', 'サイドベント', 'ローテーション', 'twist', 'sidebend', 'rotation', '转体', '侧屈')) return weightsOf('ob', 'ab')
  if (has('プランク', 'plank', '平板支撑')) return weightsOf('ab', 'ob')
  if (has('シュラッグ', 'shrug', '耸肩')) return weightsOf('tr', 'fo')
  if (has('プルオーバー', 'pullover', '上拉')) return weightsOf('la', 'cl tri')
  if (has('キックバック', 'kickback', '后踢')) return bodyPart === '脚' ? weightsOf('gl', 'ha') : weightsOf('tri', '')
  if (has('ヒップ', 'グルート', '臀', 'お尻', 'hip', 'glute')) return weightsOf('gl', 'ha')
  if (has('カーフ', 'ふくらはぎ', 'calf', 'calves', '小腿')) return weightsOf('ca', '')
  if (has('ディップ', 'dip')) return weightsOf('cl tri', 'df')
  return null
}

/**
 * 名前に付いた語で、辞書の割り当てを少し直す（例: 辞書に無い「インクライン ケーブルフライ」）。
 * 研究の割合は、その種目そのもの（辞書の名前と別名）についてのものなので、語で直すときは使わず、
 * おおまかな重みを直して返す。直さないときは、研究の割合があればそれを使う。
 */
const INCLINE_WORDS = ['インクライン', 'incline', '上斜']
const DECLINE_WORDS = ['デクライン', 'decline', '下斜']

function adjust(entry: DictionaryEntry, key: string): { weights: Weights; research?: ExerciseResearch } {
  const weights = { ...entry.coarse }
  const chest = weights.chestLower === 1 || weights.chestUpper === 1
  // 英語・中国語の名前でも同じ語で直す。もとの種目がすでにインクライン（デクライン）なら直さない
  const says = (words: string[]) => words.some((w) => key.includes(w))
  const incline = chest && says(INCLINE_WORDS) && !entry.keys[0].includes('インクライン')
  const decline = chest && says(DECLINE_WORDS) && !entry.keys[0].includes('デクライン')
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
