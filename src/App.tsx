import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { AppData, DateKey, DayLog, FlowLevel, PinLock, Settings } from './types'
import { addDays, diffDays, todayKey } from './lib/dates'
import {
  buildDayMap,
  getRuns,
  getStatus,
  predict,
  type CycleStatus,
  type DayKind,
  type PeriodRun,
  type Prediction,
} from './lib/cycle'
import { defaults, load, save } from './lib/storage'
import Onboarding from './components/Onboarding'
import TabBar, { type Tab } from './components/TabBar'
import HomeTab from './components/HomeTab'
import CalendarTab from './components/CalendarTab'
import InsightsTab from './components/InsightsTab'
import SettingsTab from './components/SettingsTab'
import DaySheet from './components/DaySheet'
import LockScreen from './components/LockScreen'

export interface AppContextValue {
  data: AppData
  today: DateKey
  runs: PeriodRun[]
  pred: Prediction | null
  status: CycleStatus
  dayMap: Map<DateKey, DayKind>
  openDay: (key: DateKey) => void
  setPeriodDay: (key: DateKey, flow: FlowLevel | null) => void
  startPeriod: () => void
  endPeriod: () => void
  /** 지난 생리를 시작일+기간으로 한 번에 등록 */
  addPeriodRun: (start: DateKey, length: number) => void
  deleteRun: (run: PeriodRun) => void
  updateLog: (key: DateKey, patch: Partial<DayLog>) => void
  updateSettings: (patch: Partial<Settings>) => void
  setLock: (lock: PinLock | null) => void
  completeOnboarding: (lastStart: DateKey | null, settings: Settings) => void
  importAll: (data: AppData) => void
  resetAll: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('AppContext missing')
  return ctx
}

function cleanLog(log: DayLog): DayLog | null {
  const out: DayLog = {}
  if (log.moods?.length) out.moods = log.moods
  if (log.symptoms?.length) out.symptoms = log.symptoms
  if (log.discharge) out.discharge = log.discharge
  if (log.sex?.length) out.sex = log.sex
  if (typeof log.temp === 'number' && !Number.isNaN(log.temp)) out.temp = log.temp
  if (log.water && log.water > 0) out.water = log.water
  if (log.meds?.length) out.meds = log.meds
  if (log.note?.trim()) out.note = log.note
  return Object.keys(out).length ? out : null
}

export default function App() {
  const [data, setData] = useState<AppData>(load)
  const [today, setToday] = useState<DateKey>(todayKey)
  const [tab, setTab] = useState<Tab>('home')
  const [sheetDate, setSheetDate] = useState<DateKey | null>(null)
  // 앱을 새로 열 때 PIN이 설정돼 있으면 잠금 상태로 시작
  const [locked, setLocked] = useState<boolean>(() => Boolean(load().lock))

  useEffect(() => {
    save(data)
  }, [data])

  // 테마 적용: 시스템 따름(기본) 또는 강제 라이트/다크
  const theme = data.settings.theme
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', theme)
    const dark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#1f161c' : '#E8507E')
  }, [theme])

  // 자정을 넘기면 오늘 날짜 갱신
  useEffect(() => {
    const t = setInterval(() => {
      const now = todayKey()
      setToday((prev) => (prev === now ? prev : now))
    }, 60_000)
    return () => clearInterval(t)
  }, [])

  const runs = useMemo(() => getRuns(data.periodDays), [data.periodDays])
  const pred = useMemo(() => predict(runs, data.settings), [runs, data.settings])
  const status = useMemo(
    () => getStatus(today, runs, pred, data.settings),
    [today, runs, pred, data.settings]
  )
  const dayMap = useMemo(
    () => buildDayMap(data.periodDays, runs, pred, data.settings, today),
    [data.periodDays, runs, pred, data.settings, today]
  )

  const value: AppContextValue = {
    data,
    today,
    runs,
    pred,
    status,
    dayMap,
    openDay: (key) => setSheetDate(key),

    setPeriodDay: (key, flow) =>
      setData((d) => {
        const periodDays = { ...d.periodDays }
        if (flow === null) delete periodDays[key]
        else periodDays[key] = { flow }
        return { ...d, periodDays }
      }),

    // 오늘부터 예상 기간만큼 자동 기록 — 이후 날짜는 auto 표시
    startPeriod: () =>
      setData((d) => {
        const len = pred?.avgPeriod ?? d.settings.periodLength
        const periodDays = { ...d.periodDays }
        for (let i = 0; i < len; i++) {
          const k = addDays(today, i)
          if (!periodDays[k]) periodDays[k] = { flow: 3, ...(i > 0 ? { auto: true } : {}) }
        }
        return { ...d, periodDays }
      }),

    // 오늘 이후로 자동 채워진 날 제거 → 생리 종료
    endPeriod: () =>
      setData((d) => {
        const currentRuns = getRuns(d.periodDays)
        const run = currentRuns.find((r) => r.start <= today && today <= r.end)
        if (!run) return d
        const periodDays = { ...d.periodDays }
        for (let k = addDays(today, 1); k <= run.end; k = addDays(k, 1)) {
          delete periodDays[k]
        }
        return { ...d, periodDays }
      }),

    addPeriodRun: (start, length) =>
      setData((d) => {
        const periodDays = { ...d.periodDays }
        for (let i = 0; i < length; i++) {
          const k = addDays(start, i)
          if (k > today) break // 미래는 기록하지 않는다
          periodDays[k] = { flow: 3 }
        }
        return { ...d, periodDays }
      }),

    deleteRun: (run) =>
      setData((d) => {
        const periodDays = { ...d.periodDays }
        for (let k = run.start; k <= run.end; k = addDays(k, 1)) {
          delete periodDays[k]
        }
        return { ...d, periodDays }
      }),

    updateLog: (key, patch) =>
      setData((d) => {
        const dayLogs = { ...d.dayLogs }
        const merged = cleanLog({ ...dayLogs[key], ...patch })
        if (merged) dayLogs[key] = merged
        else delete dayLogs[key]
        return { ...d, dayLogs }
      }),

    updateSettings: (patch) =>
      setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })),

    setLock: (lock) =>
      setData((d) => {
        const next = { ...d }
        if (lock) next.lock = lock
        else delete next.lock
        return next
      }),

    completeOnboarding: (lastStart, settings) =>
      setData((d) => {
        const periodDays = { ...d.periodDays }
        if (lastStart) {
          // 과거 시작일이면 실제 지난 만큼만, 최대 기본 생리 기간만큼 기록
          const len = Math.min(settings.periodLength, diffDays(lastStart, todayKey()) + 1)
          for (let i = 0; i < Math.max(1, len); i++) {
            periodDays[addDays(lastStart, i)] = { flow: 3 }
          }
        }
        return { ...d, onboarded: true, settings, periodDays }
      }),

    importAll: (imported) => setData(imported),
    resetAll: () => setData({ ...defaults(), onboarded: true }),
  }

  if (locked && data.lock) {
    return (
      <AppContext.Provider value={value}>
        <LockScreen onUnlock={() => setLocked(false)} />
      </AppContext.Provider>
    )
  }

  if (!data.onboarded) {
    return (
      <AppContext.Provider value={value}>
        <Onboarding />
      </AppContext.Provider>
    )
  }

  return (
    <AppContext.Provider value={value}>
      {tab === 'home' && <HomeTab />}
      {tab === 'calendar' && <CalendarTab />}
      {tab === 'insights' && <InsightsTab />}
      {tab === 'settings' && <SettingsTab />}
      <TabBar tab={tab} onChange={setTab} />
      {sheetDate && <DaySheet date={sheetDate} onClose={() => setSheetDate(null)} />}
    </AppContext.Provider>
  )
}
