// 訳のデータ（names.<lang>.ts と guides.<lang>.ts）の形。
// 種目名・ファミリー名・部位名は、日本語の正式な名前（DB・プリセット・辞書の名前）を鍵にする。
// 筋肉は id（部位の id と、マニアモードの細かい筋肉の id）を鍵にする。
// 訳が無いものは日本語のまま出す（src/i18n/names.ts）。

export interface NameTable {
  /** 種目名。鍵は日本語の種目名（プリセットと muscleDictionary.ts の辞書の名前）。例: 'ハンマーカール' */
  exercise: Record<string, string>
  /** ファミリー名（src/lib/exerciseFamilies.ts）。例: 'スクワット' */
  family: Record<string, string>
  /** 部位名（src/db/presets.ts の BODY_PARTS と、筋肉の group）。例: '胸'、'その他' */
  bodyPart: Record<string, string>
  /** 筋肉名。鍵は src/lib/muscleTaxonomy.ts の id。例: 'biceps'、'brachialis' */
  muscle: Record<string, string>
}

/**
 * 種目の解説（src/lib/exerciseGuides.ts）の訳。鍵は解説の鍵（辞書の種目名）。
 * ふつうの種目は steps と tips を、日本語と同じ数・同じ順で書く。
 * バリエーション（日本語の解説に variantOf がある種目）は、手順とコツをもとの種目のものを借りるので、
 * difference（VARIANT_DIFFERENCES の、もとの種目との違い）だけを書けばよい。
 * 書いていない項目は日本語のまま出す。
 */
export interface GuideText {
  /** 動作の手順 */
  steps?: string[]
  /** コツと注意点 */
  tips?: string[]
  /** バリエーションのとき: もとの種目との違い */
  difference?: string
}
