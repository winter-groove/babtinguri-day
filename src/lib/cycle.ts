import type { DateKey, PeriodDay, Settings } from '../types'
import { addDays, diffDays } from './dates'

/** 연속으로 기록된 생리일의 묶음 = 한 번의 생리 */
export interface PeriodRun {
  start: DateKey
  end: DateKey
  length: number
}

const MIN_CYCLE = 15
const MAX_CYCLE = 90
const MAX_PERIOD = 10
/** 예측 평균에 사용하는 최근 주기 수 */
const RECENT = 6
/** 표준편차가 이보다 크면 불규칙 주기로 안내 */
const IRREGULAR_SD = 7
/** 달력에 투영할 예측 주기 수 */
const HORIZON = 12

export function getRuns(periodDays: Record<DateKey, PeriodDay>): PeriodRun[] {
  const keys = Object.keys(periodDays).sort()
  const runs: PeriodRun[] = []
  for (const k of keys) {
    const last = runs[runs.length - 1]
    if (last && diffDays(last.end, k) === 1) {
      last.end = k
      last.length += 1
    } else {
      runs.push({ start: k, end: k, length: 1 })
    }
  }
  return runs
}

/** 연속한 생리 시작일 간격 중 그럴듯한 값(15~90일)만 — 기록 누락으로 생긴 극단값은 평균에서 제외 */
export function cycleLengths(runs: PeriodRun[]): number[] {
  const out: number[] = []
  for (let i = 1; i < runs.length; i++) {
    const len = diffDays(runs[i - 1].start, runs[i].start)
    if (len >= MIN_CYCLE && len <= MAX_CYCLE) out.push(len)
  }
  return out
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length
}

export interface FertileWindow {
  start: DateKey
  ovulation: DateKey
  end: DateKey
}

export interface Prediction {
  avgCycle: number
  avgPeriod: number
  /** 최근 주기 표준편차 — 완결 주기 2개 미만이면 null */
  stdDev: number | null
  irregular: boolean
  /** 평균에 실제로 쓰인 완결 주기 수 */
  basedOnCycles: number
  /** 마지막 생리 시작일 기준 다가올 예측 시작일들 */
  nextStarts: DateKey[]
  /** nextStarts와 짝을 이루는 가임기 — 배란일 = 예정일 − 황체기 */
  fertile: FertileWindow[]
}

export function predict(runs: PeriodRun[], settings: Settings): Prediction | null {
  if (runs.length === 0) return null

  const lens = cycleLengths(runs).slice(-RECENT)
  const avgCycle = lens.length >= 1 ? Math.round(mean(lens)) : settings.cycleLength

  const plens = runs
    .slice(-RECENT)
    .map((r) => r.length)
    .filter((l) => l >= 1 && l <= MAX_PERIOD)
  const avgPeriod = plens.length ? Math.round(mean(plens)) : settings.periodLength

  let stdDev: number | null = null
  if (lens.length >= 2) {
    const m = mean(lens)
    stdDev = Math.sqrt(mean(lens.map((l) => (l - m) ** 2)))
  }

  const nextStarts: DateKey[] = []
  const fertile: FertileWindow[] = []
  let s = runs[runs.length - 1].start
  for (let i = 0; i < HORIZON; i++) {
    s = addDays(s, avgCycle)
    nextStarts.push(s)
    const ovulation = addDays(s, -settings.lutealLength)
    fertile.push({ start: addDays(ovulation, -5), ovulation, end: addDays(ovulation, 1) })
  }

  return {
    avgCycle,
    avgPeriod,
    stdDev,
    irregular: stdDev !== null && stdDev > IRREGULAR_SD,
    basedOnCycles: lens.length,
    nextStarts,
    fertile,
  }
}

export type Phase = 'menstrual' | 'follicular' | 'fertile' | 'ovulation' | 'luteal'

export const PHASE_LABEL: Record<Phase, string> = {
  menstrual: '생리기',
  follicular: '난포기',
  fertile: '가임기',
  ovulation: '배란 예정일',
  luteal: '황체기',
}

export interface CycleStatus {
  kind: 'noData' | 'onPeriod' | 'waiting' | 'late'
  /** 현재 주기 일차 (1부터) — noData면 0 */
  cycleDay: number
  phase: Phase
  /** onPeriod일 때 현재 생리 run */
  run?: PeriodRun
  nextStart: DateKey | null
  /** 다음 생리까지 남은 일수 (예정일 당일 = 0, 지났으면 음수) */
  daysToNext: number | null
  /** kind === 'late'일 때 지연 일수 */
  lateDays: number
}

export function getStatus(
  today: DateKey,
  runs: PeriodRun[],
  pred: Prediction | null,
  _settings: Settings
): CycleStatus {
  if (!pred || runs.length === 0) {
    return { kind: 'noData', cycleDay: 0, phase: 'follicular', nextStart: null, daysToNext: null, lateDays: 0 }
  }

  const past = runs.filter((r) => r.start <= today)
  const lastRun = past[past.length - 1]
  if (!lastRun) {
    // 모든 기록이 미래에 있는 예외 케이스 — 첫 기록을 다음 생리로 취급
    const first = runs[0]
    return {
      kind: 'waiting',
      cycleDay: 0,
      phase: 'follicular',
      nextStart: first.start,
      daysToNext: diffDays(today, first.start),
      lateDays: 0,
    }
  }

  const cycleDay = diffDays(lastRun.start, today) + 1
  const nextStart = addDays(lastRun.start, pred.avgCycle)
  const ovulation = addDays(nextStart, -_settings.lutealLength)
  const fertileStart = addDays(ovulation, -5)
  const fertileEnd = addDays(ovulation, 1)
  const daysToNext = diffDays(today, nextStart)

  if (today <= lastRun.end) {
    return { kind: 'onPeriod', cycleDay, phase: 'menstrual', run: lastRun, nextStart, daysToNext, lateDays: 0 }
  }

  if (daysToNext < 0) {
    return { kind: 'late', cycleDay, phase: 'luteal', nextStart, daysToNext, lateDays: -daysToNext }
  }

  let phase: Phase
  if (today < fertileStart) phase = 'follicular'
  else if (today === ovulation) phase = 'ovulation'
  else if (today <= fertileEnd) phase = 'fertile'
  else phase = 'luteal'

  return { kind: 'waiting', cycleDay, phase, nextStart, daysToNext, lateDays: 0 }
}

export type DayKind = 'period' | 'predicted' | 'fertile' | 'ovulation'

const PRIORITY: Record<DayKind, number> = { period: 4, ovulation: 3, fertile: 2, predicted: 1 }

function mark(map: Map<DateKey, DayKind>, key: DateKey, kind: DayKind) {
  const cur = map.get(key)
  if (!cur || PRIORITY[kind] > PRIORITY[cur]) map.set(key, kind)
}

/**
 * 달력용 날짜 → 표시 종류 맵.
 * 우선순위: 실제 생리 > 배란일 > 가임기 > 생리 예정.
 * - 예측 생리일은 오늘 이후만 표시
 * - 지난 주기의 가임기는 실제 다음 생리 시작일로 역산해 표시
 */
export function buildDayMap(
  periodDays: Record<DateKey, PeriodDay>,
  runs: PeriodRun[],
  pred: Prediction | null,
  settings: Settings,
  today: DateKey
): Map<DateKey, DayKind> {
  const map = new Map<DateKey, DayKind>()

  if (pred) {
    for (const s of pred.nextStarts) {
      for (let i = 0; i < pred.avgPeriod; i++) {
        const k = addDays(s, i)
        if (k >= today) mark(map, k, 'predicted')
      }
    }
    for (const f of pred.fertile) {
      for (let k = f.start; k <= f.end; k = addDays(k, 1)) {
        mark(map, k, k === f.ovulation ? 'ovulation' : 'fertile')
      }
    }
  }

  // 완결된 과거 주기: 실제 다음 시작일 기준으로 배란/가임기 역산
  for (let i = 1; i < runs.length; i++) {
    const len = diffDays(runs[i - 1].start, runs[i].start)
    if (len < MIN_CYCLE || len > MAX_CYCLE) continue
    const ovulation = addDays(runs[i].start, -settings.lutealLength)
    if (ovulation <= runs[i - 1].end) continue // 생리 기간과 겹치면 표시 생략
    for (let k = addDays(ovulation, -5); k <= addDays(ovulation, 1); k = addDays(k, 1)) {
      mark(map, k, k === ovulation ? 'ovulation' : 'fertile')
    }
  }

  for (const k of Object.keys(periodDays)) {
    mark(map, k, 'period')
  }

  return map
}

export interface CycleSummary {
  start: DateKey
  /** 완결 주기의 길이 — 진행 중이면 null */
  cycleLen: number | null
  periodLen: number
  /** 주기 내 배란일 위치 (0-기반) — 표시 불가면 null */
  ovulationIdx: number | null
  ongoing: boolean
  /** 진행 중 주기의 예측 길이 */
  predictedLen?: number
}

/** 분석 탭 히스토리 — 최신 주기가 먼저 */
export function cycleSummaries(runs: PeriodRun[], pred: Prediction | null, settings: Settings): CycleSummary[] {
  const out: CycleSummary[] = []
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i]
    const isLast = i === runs.length - 1
    const cycleLen = isLast ? null : diffDays(run.start, runs[i + 1].start)
    const effectiveLen = cycleLen ?? pred?.avgCycle ?? settings.cycleLength
    let ovulationIdx: number | null = effectiveLen - settings.lutealLength
    if (ovulationIdx < run.length || ovulationIdx >= effectiveLen) ovulationIdx = null
    out.push({
      start: run.start,
      cycleLen,
      periodLen: run.length,
      ovulationIdx,
      ongoing: isLast,
      ...(isLast ? { predictedLen: effectiveLen } : {}),
    })
  }
  return out.reverse()
}
