// 画面の言語の切り替え（日本語・英語・簡体字中国語）。
// 画面の文言は messages/（ja.ts が正本）、種目名・部位名・筋肉名・解説の訳は data/ にある。

export { useLang, useT } from './context'
export { LANGS, type Lang } from './lang'
export { LanguageProvider } from './LanguageProvider'
export { translator, type MessageKey, type T } from './translate'
