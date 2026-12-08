// 表示する言語を選ぶ部品。選ぶとすぐに画面の言語が変わる（読み込み直しは要らない）。

import { LANGS, useLang, useT } from '../i18n'
import { Segmented } from './ui'

/** 設定の画面用。ほかの選択肢と同じ切り替えの見た目 */
export function LanguagePicker() {
  const { lang, setLang } = useLang()
  const t = useT()
  return <Segmented label={t('settings.language')} value={lang} onChange={setLang} options={LANGS} />
}

/** ログインの画面用の小さな切り替え */
export function CompactLanguagePicker() {
  const { lang, setLang } = useLang()
  const t = useT()
  return (
    <div role="group" aria-label={t('settings.language')} className="flex justify-center gap-1 text-sm">
      {LANGS.map((l) => (
        <button
          key={l.value}
          type="button"
          lang={l.tag}
          aria-pressed={l.value === lang}
          className={`min-h-9 rounded-lg px-2.5 ${l.value === lang ? 'bg-surface-2 font-bold' : 'text-muted'}`}
          onClick={() => setLang(l.value)}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
