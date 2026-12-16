import { useEffect, useRef } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider } from './app/AppProvider'
import { useApp, usePendingCount } from './app/context'
import { TimerBar } from './components/ExerciseTimer'
import { LanguageProvider, useT, type MessageKey } from './i18n'
import { ExercisePage } from './pages/ExercisePage'
import { GrowthPage } from './pages/GrowthPage'
import { HomePage } from './pages/HomePage'
import { LogPage } from './pages/LogPage'
import { RankingPage } from './pages/RankingPage'
import { SettingsPage } from './pages/SettingsPage'

const TABS: { to: string; label: MessageKey; icon: string }[] = [
  { to: '/', label: 'tab.home', icon: 'M4 11l8-7 8 7M6 10v10h4v-6h4v6h4V10' },
  { to: '/log', label: 'tab.log', icon: 'M4 12h16M7 8v8M17 8v8M2.5 10v4M21.5 10v4' },
  { to: '/growth', label: 'tab.growth', icon: 'M3 17l5-5 4 3 8-9M15 6h5v5' },
  { to: '/ranking', label: 'tab.ranking', icon: 'M4 20V11h5v9M9.5 20V5h5v15M15 20v-6h5v6' },
  { to: '/settings', label: 'tab.settings', icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4' },
]

function TabBar() {
  const { mode } = useApp()
  const pending = usePendingCount()
  const t = useT()
  return (
    <nav className="z-10 shrink-0 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-md">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end
            className={({ isActive }) =>
              `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs ${
                isActive ? 'font-bold text-accent' : 'text-muted'
              }`
            }
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={tab.icon} />
            </svg>
            {t(tab.label)}
            {tab.to === '/settings' && mode === 'cloud' && pending > 0 && (
              <span
                className="absolute right-[calc(50%-1.25rem)] top-1.5 h-2 w-2 rounded-full bg-danger"
                aria-label={t('tab.pending', { n: pending })}
              />
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

/**
 * 画面の枠。ページ全体ではなく中身の領域だけをスクロールさせ、タブバーはその外に置く。
 * こうすると、スクロールやブラウザのツールバーの伸び縮みでタブバーが動かない。
 */
function Shell() {
  const { pathname } = useLocation()
  const scroller = useRef<HTMLElement>(null)
  // タブを切り替えたら、いちばん上から見せる
  useEffect(() => {
    scroller.current?.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex h-dvh flex-col">
      <main ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-md px-3 pb-6 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/log" element={<LogPage />} />
            <Route path="/growth" element={<GrowthPage />} />
            <Route path="/exercise/:id" element={<ExercisePage />} />
            <Route path="/ranking" element={<RankingPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
      <TimerBar />
      <TabBar />
    </div>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <AppProvider>
        <BrowserRouter>
          <Shell />
        </BrowserRouter>
      </AppProvider>
    </LanguageProvider>
  )
}
