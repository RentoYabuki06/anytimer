import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, useExercises, useManiacMode } from '../app/context'
import { addExercise, saveMuscleOverride, type ExerciseRow, type SetRow } from '../db'
import { BODY_PARTS } from '../db/presets'
import { useT } from '../i18n'
import { bodyPartName, exerciseName, familyName, nameMatches } from '../i18n/names'
import { familyOf, groupByFamily, type ExerciseFamily } from '../lib/exerciseFamilies'
import { DICTIONARY, searchDictionary, suggestMuscles } from '../lib/muscleDictionary'
import { describeWeights, equivalentWeights, sourceLabel, type Weights } from '../lib/muscles'
import { ExerciseIcon } from './ExercisePhoto'
import { MuscleChips } from './MuscleEditor'
import { Button, Sheet } from './ui'

const RECENT_COUNT = 6

export function ExercisePicker({
  allSets,
  onPick,
  onClose,
}: {
  allSets: SetRow[]
  onPick: (exerciseId: string) => void
  onClose: () => void
}) {
  const { db, userId } = useApp()
  const t = useT()
  const lang = t.lang
  const maniac = useManiacMode()
  const exercises = useExercises()
  const [query, setQuery] = useState('')
  /** 新しい種目の部位。null なら辞書の候補（なければ先頭の部位）を使う */
  const [chosenPart, setChosenPart] = useState<string | null>(null)
  /** 新しい種目の筋肉。null なら候補のまま */
  const [chosenMuscles, setChosenMuscles] = useState<Weights | null>(null)
  const [editingMuscles, setEditingMuscles] = useState(false)
  /** 開いているファミリー（検索していないとき） */
  const [openFamilies, setOpenFamilies] = useState<ReadonlySet<string>>(new Set<string>())
  /** 検索中に自分で閉じたファミリー。検索中は当てはまるファミリーを開いておき、ここにあるものだけ閉じる */
  const [closedWhileSearching, setClosedWhileSearching] = useState<ReadonlySet<string>>(new Set<string>())

  /** 種目ごとの、最後に記録した時刻 */
  const lastUsed = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of allSets) {
      const key = `${s.performedOn} ${s.createdAt}`
      if (key > (map.get(s.exerciseId) ?? '')) map.set(s.exerciseId, key)
    }
    return map
  }, [allSets])

  const q = query.trim()
  // 種目名か、ファミリー名（「カール」など）に当たれば出す。日本語の名前と、いまの言語の名前の両方で探す
  const matched = exercises.filter((e) => {
    const family = familyOf(e.id)
    return (
      nameMatches(e.name, exerciseName(e.name, lang), q) ||
      (family !== undefined && nameMatches(family.name, familyName(family.name, lang), q))
    )
  })
  const recent = matched
    .filter((e) => lastUsed.has(e.id))
    .sort((a, b) => lastUsed.get(b.id)!.localeCompare(lastUsed.get(a.id)!))
    .slice(0, RECENT_COUNT)
  const recentIds = new Set(recent.map((e) => e.id))
  // ファミリーの中には最近の種目も残す（バリエーションが欠けて見えないように）。1 行で出す種目は、最近の種目と重ねない
  const rest = BODY_PARTS.map((part) => ({
    part,
    groups: groupByFamily(matched.filter((e) => e.bodyPart === part)).filter(
      (g) => g.kind === 'family' || !recentIds.has(g.item.id),
    ),
  })).filter((g) => g.groups.length > 0)

  const isOpen = (family: ExerciseFamily) =>
    q ? !closedWhileSearching.has(family.name) : openFamilies.has(family.name)
  const toggle = (family: ExerciseFamily) => {
    const flip = (set: ReadonlySet<string>) => {
      const next = new Set(set)
      if (next.has(family.name)) next.delete(family.name)
      else next.add(family.name)
      return next
    }
    if (q) setClosedWhileSearching(flip)
    else setOpenFamilies(flip)
  }

  // 日本語の名前か、いまの言語の名前と同じ種目があれば、新しく作らずにそれを選んでもらう
  const sameName = (name: string) =>
    name === q || exerciseName(name, lang).toLocaleLowerCase() === q.toLocaleLowerCase()
  const canCreate = q.length > 0 && q.length <= 40 && !exercises.some((e) => sameName(e.name))

  // 新しい種目の候補: 辞書に名前があれば部位もそこから決め、筋肉の紐付けを出す
  const fromName = suggestMuscles({ name: q, bodyPart: '' })
  const bodyPart = chosenPart ?? (fromName.source.kind === 'dictionary' ? fromName.source.bodyPart : BODY_PARTS[0])
  const suggestion = suggestMuscles({ name: q, bodyPart })
  const muscles = chosenMuscles ?? suggestion.weights
  /** 入力中の名前に近い、辞書の種目（まだ登録していないもの） */
  const similar = canCreate
    ? [
        ...new Set([
          ...searchDictionary(q),
          // 訳した名前で当たる辞書の種目（英語で「hammer」と打ったときなど）
          ...(lang === 'ja'
            ? []
            : DICTIONARY.filter((entry) => nameMatches(entry.name, exerciseName(entry.name, lang), q)).slice(0, 6)),
        ]),
      ]
        .filter((entry) => entry.name !== q && !exercises.some((e) => e.name === entry.name))
        .slice(0, 6)
    : []

  const changeQuery = (value: string) => {
    setQuery(value)
    setClosedWhileSearching(new Set<string>())
    setChosenPart(null)
    setChosenMuscles(null)
    setEditingMuscles(false)
  }

  const create = async () => {
    const id = await addExercise(db, userId, { name: q, bodyPart })
    if (!equivalentWeights(muscles, suggestion.weights)) await saveMuscleOverride(db, id, muscles)
    onPick(id)
  }

  const row = (e: ExerciseRow, nested = false) => (
    <li key={e.id} className={`flex items-center border-b border-border ${nested ? 'pl-4 last:border-b-0' : ''}`}>
      <button
        type="button"
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-1.5 text-left active:bg-surface-2"
        onClick={() => onPick(e.id)}
      >
        <ExerciseIcon exercise={e} className={nested ? 'h-9 w-9' : 'h-11 w-11'} />
        <span className="truncate">{exerciseName(e.name, lang)}</span>
      </button>
      <Link
        to={`/exercise/${e.id}`}
        aria-label={t('picker.details', { name: exerciseName(e.name, lang) })}
        className="flex h-11 w-11 shrink-0 items-center justify-center text-muted active:opacity-70"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 7.5v.5" />
        </svg>
      </Link>
    </li>
  )

  /** ファミリーの行。タップで開閉し、開くとバリエーションを並べる */
  const familyRow = (family: ExerciseFamily, items: ExerciseRow[]) => {
    const open = isOpen(family)
    // いちばん最近に記録したバリエーション
    const last = items
      .filter((e) => lastUsed.has(e.id))
      .sort((a, b) => lastUsed.get(b.id)!.localeCompare(lastUsed.get(a.id)!))[0]
    const listId = `family-${family.name}`
    return (
      <li key={family.name} className="border-b border-border">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          className="flex min-h-14 w-full items-center gap-3 py-1.5 text-left active:bg-surface-2"
          onClick={() => toggle(family)}
        >
          <ExerciseIcon exercise={last ?? items[0]} className="h-11 w-11" />
          <span className="min-w-0 flex-1">
            <span className="block truncate">{familyName(family.name, lang)}</span>
            {last && (
              <span className="block truncate text-xs text-muted">
                {t('picker.last', { name: exerciseName(last.name, lang) })}
              </span>
            )}
          </span>
          <span className="tabular shrink-0 text-xs text-muted">{t('picker.variations', { n: items.length })}</span>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center text-muted">
            <svg
              viewBox="0 0 24 24"
              className={`h-5 w-5 transition-transform ${open ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
        {open && (
          <ul id={listId} className="border-t border-border">
            {items.map((e) => row(e, true))}
          </ul>
        )}
      </li>
    )
  }

  return (
    <Sheet title={t('picker.title')} onClose={onClose}>
      <input
        type="search"
        aria-label={t('picker.search')}
        placeholder={t('picker.placeholder')}
        className="mb-2 min-h-12 w-full rounded-xl bg-surface-2 px-4 outline-none"
        value={query}
        onChange={(e) => changeQuery(e.target.value)}
      />

      {canCreate && (
        <div className="mb-3 rounded-xl border border-border p-3">
          <p className="pb-2 text-sm">{t('picker.addNew', { name: q })}</p>
          <div className="flex gap-2">
            <select
              aria-label={t('common.bodyPart')}
              className="min-h-12 flex-1 rounded-xl bg-surface-2 px-3"
              value={bodyPart}
              onChange={(e) => setChosenPart(e.target.value)}
            >
              {BODY_PARTS.map((p) => (
                <option key={p} value={p}>
                  {bodyPartName(p, lang)}
                </option>
              ))}
            </select>
            <Button variant="primary" onClick={create}>
              {t('common.add')}
            </Button>
          </div>

          <div className="pt-3 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-muted">
                {t('picker.muscles', { source: sourceLabel(suggestion.source, bodyPart, t) })}
              </span>
              <button
                type="button"
                className="min-h-8 shrink-0 text-sm text-accent"
                onClick={() => setEditingMuscles(!editingMuscles)}
              >
                {editingMuscles ? t('common.close') : t('common.change')}
              </button>
            </div>
            {editingMuscles ? (
              <div className="pt-2">
                <MuscleChips weights={muscles} onChange={setChosenMuscles} />
              </div>
            ) : (
              <p>{describeWeights(muscles, maniac, t)}</p>
            )}
          </div>

          {similar.length > 0 && (
            <div className="pt-3">
              <p className="text-xs text-muted">{t('picker.didYouMean')}</p>
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                {similar.map((entry) => (
                  <button
                    key={entry.name}
                    type="button"
                    className="min-h-9 rounded-full border border-border px-3 text-sm active:bg-surface-2"
                    onClick={() => changeQuery(entry.name)}
                  >
                    {exerciseName(entry.name, lang)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {recent.length > 0 && (
        <>
          <h3 className="pt-2 text-xs font-bold text-muted">{t('picker.recent')}</h3>
          <ul>{recent.map((e) => row(e))}</ul>
        </>
      )}
      {rest.map((g) => (
        <div key={g.part}>
          <h3 className="pt-4 text-xs font-bold text-muted">{bodyPartName(g.part, lang)}</h3>
          <ul>
            {g.groups.map((group) =>
              group.kind === 'family' ? familyRow(group.family, group.items) : row(group.item),
            )}
          </ul>
        </div>
      ))}
      {matched.length === 0 && !canCreate && <p className="py-6 text-center text-muted">{t('common.noMatch')}</p>}
    </Sheet>
  )
}
