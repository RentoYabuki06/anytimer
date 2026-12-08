import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { useT } from '../i18n'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger'
}

const VARIANTS = {
  primary: 'bg-button text-button-text font-bold',
  secondary: 'bg-surface-2 text-text font-medium',
  danger: 'bg-surface-2 text-danger font-medium',
}

export function Button({ variant = 'secondary', className = '', ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-xl px-4 active:opacity-70 disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-surface p-4 ${className}`}>{children}</section>
}

export function PageTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex items-center justify-between px-1 pb-3 pt-2">
      <h1 className="text-xl font-bold">{children}</h1>
      {right}
    </header>
  )
}

/** 画面下から出るシート */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const t = useT()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-3xl bg-surface pb-[max(1rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" className="min-h-10 px-2 text-muted" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
        <div className="overflow-y-auto px-5">{children}</div>
      </div>
    </div>
  )
}

/** − と ＋ で値を変える入力。数字をタップすれば直接入力もできる */
export function Stepper({
  label,
  unit,
  value,
  step,
  min,
  max,
  onChange,
}: {
  label: string
  unit: string
  value: number
  step: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  const t = useT()
  // 直接入力している間だけ、入力途中の文字列（"62." など）を保つ
  const [draft, setDraft] = useState<string | null>(null)

  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100))
  const bump = (delta: number) => onChange(clamp(value + delta))

  return (
    <div>
      <div className="pb-1 text-sm text-muted">{label}</div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={t('stepper.decrease', { label, step })}
          className="h-16 w-16 shrink-0 rounded-2xl bg-surface-2 text-3xl active:opacity-70"
          onClick={() => bump(-step)}
        >
          −
        </button>
        <div className="flex min-w-0 flex-1 items-baseline justify-center gap-1 pl-6">
          <input
            aria-label={label}
            inputMode="decimal"
            className="tabular w-32 min-w-0 bg-transparent text-center text-4xl font-bold outline-none"
            value={draft ?? String(value)}
            onChange={(e) => {
              setDraft(e.target.value)
              const v = Number(e.target.value)
              if (e.target.value !== '' && Number.isFinite(v)) onChange(clamp(v))
            }}
            onBlur={() => setDraft(null)}
            onFocus={(e) => {
              setDraft(String(value))
              e.target.select()
            }}
          />
          <span className="min-w-6 shrink-0 text-muted">{unit}</span>
        </div>
        <button
          type="button"
          aria-label={t('stepper.increase', { label, step })}
          className="h-16 w-16 shrink-0 rounded-2xl bg-surface-2 text-3xl active:opacity-70"
          onClick={() => bump(step)}
        >
          ＋
        </button>
      </div>
    </div>
  )
}

/** 2〜4 個の選択肢を切り替える */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-xl bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          className={`min-h-9 flex-1 rounded-lg px-2 text-sm ${
            o.value === value ? 'bg-surface font-bold shadow-sm' : 'text-muted'
          }`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
