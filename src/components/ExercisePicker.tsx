import { useMemo, useState } from 'react'
import { useApp, useExercises } from '../app/context'
import { addExercise, type ExerciseRow, type SetRow } from '../db'
import { BODY_PARTS } from '../db/presets'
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
  const [bodyPart, setBodyPart] = useState(BODY_PARTS[0])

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

  const create = async () => {
    const id = await addExercise(db, userId, { name: q, bodyPart })
    onPick(id)
  }

  const row = (e: ExerciseRow) => (
    <li key={e.id}>
      <button
        type="button"
        className="min-h-12 w-full border-b border-border text-left active:bg-surface-2"
        onClick={() => onPick(e.id)}
      >
        {e.name}
      </button>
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
        onChange={(e) => setQuery(e.target.value)}
      />

      {canCreate && (
        <div className="mb-3 rounded-xl border border-border p-3">
          <p className="pb-2 text-sm">「{q}」を新しい種目として追加</p>
          <div className="flex gap-2">
            <select
              aria-label="部位"
              className="min-h-12 flex-1 rounded-xl bg-surface-2 px-3"
              value={bodyPart}
              onChange={(e) => setBodyPart(e.target.value)}
            >
              {BODY_PARTS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <Button variant="primary" onClick={create}>
              追加
            </Button>
          </div>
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
