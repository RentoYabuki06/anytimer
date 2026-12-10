// 種目の写真。一覧に出す小さなアイコンと、開始 → 終了の姿勢を交互に見せる大きな表示。
// 写真のない種目（辞書に当たらない、自分で追加した種目など）は、部位の頭文字を出す。

import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { bodyPartName } from '../i18n/names'
import { guideOf, photoUrl } from '../lib/exerciseGuides'

type ExerciseLike = { name: string; bodyPart: string }

/** 一覧用の正方形のアイコン。大きさは className（h-12 w-12 など）で決める */
export function ExerciseIcon({
  exercise,
  className = 'h-12 w-12',
}: {
  exercise: ExerciseLike | undefined
  className?: string
}) {
  const t = useT()
  const photo = exercise ? guideOf(exercise)?.guide.photo : null
  const box = `shrink-0 overflow-hidden rounded-xl bg-surface-2 ${className}`
  if (!photo) {
    return (
      <span aria-hidden="true" className={`flex items-center justify-center text-sm font-bold text-muted ${box}`}>
        {exercise ? [...bodyPartName(exercise.bodyPart, t.lang)][0] : '？'}
      </span>
    )
  }
  return (
    <img
      src={photoUrl(photo, 'thumb')}
      alt=""
      loading="lazy"
      decoding="async"
      width={144}
      height={144}
      className={`object-cover ${box}`}
    />
  )
}

const FRAME_MS = 1100

/** 開始と終了の姿勢を交互に見せる。タップで止める・動かす */
export function ExerciseMotion({ photo, name }: { photo: string; name: string }) {
  const t = useT()
  const [frame, setFrame] = useState<0 | 1>(0)
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setFrame((f) => (f === 0 ? 1 : 0)), FRAME_MS)
    return () => clearInterval(timer)
  }, [playing])

  return (
    <button
      type="button"
      aria-label={t('photo.motion', { name, action: playing ? t('photo.pause') : t('photo.play') })}
      className="relative block aspect-[3/2] w-full overflow-hidden rounded-2xl bg-surface-2"
      onClick={() => {
        if (playing) setPlaying(false)
        else {
          setFrame((f) => (f === 0 ? 1 : 0))
          setPlaying(true)
        }
      }}
    >
      {([0, 1] as const).map((i) => (
        <img
          key={i}
          src={photoUrl(photo, i === 0 ? '0' : '1')}
          alt=""
          decoding="async"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
            frame === i ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
        {playing ? (frame === 0 ? t('photo.start') : t('photo.end')) : t('photo.tapToPlay')}
      </span>
    </button>
  )
}
