import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, useExercises } from '../app/context'
import { addExercise, saveMuscleOverride, type ExerciseRow, type SetRow } from '../db'
import { BODY_PARTS } from '../db/presets'
import { searchDictionary, sourceLabel, suggestMuscles } from '../lib/muscleDictionary'
import { describeWeights, sameWeights, type Weights } from '../lib/muscles'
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
  const exercises = useExercises()
  const [query, setQuery] = useState('')
  /** 新しい種目の部位。null なら辞書の候補（なければ先頭の部位）を使う */
  const [chosenPart, setChosenPart] = useState<string | null>(null)
  /** 新しい種目の筋肉。null なら候補のまま */
  const [chosenMuscles, setChosenMuscles] = useState<Weights | null>(null)
  const [editingMuscles, setEditingMuscles] = useState(false)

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
  const matched = exercises.filter((e) => e.name.includes(q))
  const recent = matched
    .filter((e) => lastUsed.has(e.id))
    .sort((a, b) => lastUsed.get(b.id)!.localeCompare(lastUsed.get(a.id)!))
    .slice(0, RECENT_COUNT)
  const recentIds = new Set(recent.map((e) => e.id))
  const rest = BODY_PARTS.map((part) => ({
    part,
    items: matched.filter((e) => e.bodyPart === part && !recentIds.has(e.id)),
  })).filter((g) => g.items.length > 0)

  const canCreate = q.length > 0 && q.length <= 40 && !exercises.some((e) => e.name === q)

  // 新しい種目の候補: 辞書に名前があれば部位もそこから決め、筋肉の紐付けを出す
  const fromName = suggestMuscles({ name: q, bodyPart: '' })
  const bodyPart = chosenPart ?? (fromName.source.kind === 'dictionary' ? fromName.source.bodyPart : BODY_PARTS[0])
  const suggestion = suggestMuscles({ name: q, bodyPart })
  const muscles = chosenMuscles ?? suggestion.weights
  /** 入力中の名前に近い、辞書の種目（まだ登録していないもの） */
  const similar = canCreate
    ? searchDictionary(q).filter((entry) => entry.name !== q && !exercises.some((e) => e.name === entry.name))
    : []

  const changeQuery = (value: string) => {
    setQuery(value)
    setChosenPart(null)
    setChosenMuscles(null)
    setEditingMuscles(false)
  }

  const create = async () => {
    const id = await addExercise(db, userId, { name: q, bodyPart })
    if (!sameWeights(muscles, suggestion.weights)) await saveMuscleOverride(db, id, muscles)
    onPick(id)
  }

  const row = (e: ExerciseRow) => (
    <li key={e.id} className="flex items-center border-b border-border">
      <button
        type="button"
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-1.5 text-left active:bg-surface-2"
        onClick={() => onPick(e.id)}
      >
        <ExerciseIcon exercise={e} className="h-11 w-11" />
        <span className="truncate">{e.name}</span>
      </button>
      <Link
        to={`/exercise/${e.id}`}
        aria-label={`${e.name}のやり方と記録を見る`}
        className="flex h-11 w-11 shrink-0 items-center justify-center text-muted active:opacity-70"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 7.5v.5" />
        </svg>
      </Link>
    </li>
  )

  return (
    <Sheet title="種目を選ぶ" onClose={onClose}>
      <input
        type="search"
        aria-label="種目を検索"
        placeholder="検索、または新しい種目名"
        className="mb-2 min-h-12 w-full rounded-xl bg-surface-2 px-4 outline-none"
        value={query}
        onChange={(e) => changeQuery(e.target.value)}
      />

      {canCreate && (
        <div className="mb-3 rounded-xl border border-border p-3">
          <p className="pb-2 text-sm">「{q}」を新しい種目として追加</p>
          <div className="flex gap-2">
            <select
              aria-label="部位"
              className="min-h-12 flex-1 rounded-xl bg-surface-2 px-3"
              value={bodyPart}
              onChange={(e) => setChosenPart(e.target.value)}
            >
              {BODY_PARTS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <Button variant="primary" onClick={create}>
              追加
            </Button>
          </div>

          <div className="pt-3 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-muted">使う筋肉（{sourceLabel(suggestion.source, bodyPart)}）</span>
              <button
                type="button"
                className="min-h-8 shrink-0 text-sm text-accent"
                onClick={() => setEditingMuscles(!editingMuscles)}
              >
                {editingMuscles ? '閉じる' : '変える'}
              </button>
            </div>
            {editingMuscles ? (
              <div className="pt-2">
                <MuscleChips weights={muscles} onChange={setChosenMuscles} />
              </div>
            ) : (
              <p>{describeWeights(muscles)}</p>
            )}
          </div>

          {similar.length > 0 && (
            <div className="pt-3">
              <p className="text-xs text-muted">もしかして（タップで名前を入れ替え）</p>
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                {similar.map((entry) => (
                  <button
                    key={entry.name}
                    type="button"
                    className="min-h-9 rounded-full border border-border px-3 text-sm active:bg-surface-2"
                    onClick={() => changeQuery(entry.name)}
                  >
                    {entry.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {recent.length > 0 && (
        <>
          <h3 className="pt-2 text-xs font-bold text-muted">最近の種目</h3>
          <ul>{recent.map(row)}</ul>
        </>
      )}
      {rest.map((g) => (
        <div key={g.part}>
          <h3 className="pt-4 text-xs font-bold text-muted">{g.part}</h3>
          <ul>{g.items.map(row)}</ul>
        </div>
      ))}
      {matched.length === 0 && !canCreate && <p className="py-6 text-center text-muted">該当なし</p>}
    </Sheet>
  )
}
