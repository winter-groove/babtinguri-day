import { describe, it, expect } from 'vitest'
import { addDays, diffDays, monthGrid, toKey, fromKey } from './dates'
import {
  getRuns,
  cycleLengths,
  predict,
  getStatus,
  buildDayMap,
  cycleSummaries,
} from './cycle'
import type { PeriodDay, Settings } from '../types'

const SETTINGS: Settings = { cycleLength: 28, periodLength: 5, lutealLength: 14, theme: 'system' }

function markRange(days: Record<string, PeriodDay>, start: string, len: number) {
  for (let i = 0; i < len; i++) days[addDays(start, i)] = { flow: 3 }
}

/** 3월~5월 4회 생리: 주기 28·29·29일, 생리 5·4·5·4일 */
function fixture(): Record<string, PeriodDay> {
  const days: Record<string, PeriodDay> = {}
  markRange(days, '2026-03-01', 5)
  markRange(days, '2026-03-29', 4)
  markRange(days, '2026-04-27', 5)
  markRange(days, '2026-05-26', 4)
  return days
}

describe('dates', () => {
  it('addDays가 월/연 경계를 넘는다', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('diffDays 부호: 미래가 양수', () => {
    expect(diffDays('2026-03-01', '2026-03-29')).toBe(28)
    expect(diffDays('2026-03-29', '2026-03-01')).toBe(-28)
    expect(diffDays('2026-07-12', '2026-07-12')).toBe(0)
  })

  it('toKey/fromKey 왕복', () => {
    expect(toKey(fromKey('2026-07-05'))).toBe('2026-07-05')
  })

  it('monthGrid는 일요일 시작 6주', () => {
    const grid = monthGrid(2026, 7) // 2026-07-01은 수요일
    expect(grid).toHaveLength(6)
    expect(grid[0]).toHaveLength(7)
    expect(grid[0][0]).toBe('2026-06-28') // 일요일
    expect(grid[0][3]).toBe('2026-07-01')
  })
})

describe('getRuns', () => {
  it('연속일을 하나의 생리로 묶는다', () => {
    const runs = getRuns(fixture())
    expect(runs).toHaveLength(4)
    expect(runs[0]).toEqual({ start: '2026-03-01', end: '2026-03-05', length: 5 })
    expect(runs[3]).toEqual({ start: '2026-05-26', end: '2026-05-29', length: 4 })
  })

  it('하루 비면 별도 생리로 분리한다', () => {
    const days: Record<string, PeriodDay> = {
      '2026-03-01': { flow: 3 },
      '2026-03-03': { flow: 2 },
    }
    expect(getRuns(days)).toHaveLength(2)
  })
})

describe('predict', () => {
  it('최근 주기 평균으로 다음 생리를 예측한다', () => {
    const runs = getRuns(fixture())
    expect(cycleLengths(runs)).toEqual([28, 29, 29])
    const pred = predict(runs, SETTINGS)!
    expect(pred.avgCycle).toBe(29) // (28+29+29)/3 = 28.67 → 29
    expect(pred.avgPeriod).toBe(5) // (5+4+5+4)/4 = 4.5 → 5
    expect(pred.nextStarts[0]).toBe('2026-06-24') // 05-26 + 29
    expect(pred.fertile[0].ovulation).toBe('2026-06-10') // 06-24 − 14
    expect(pred.fertile[0].start).toBe('2026-06-05')
    expect(pred.fertile[0].end).toBe('2026-06-11')
    expect(pred.irregular).toBe(false)
  })

  it('완결 주기가 없으면 설정 기본값을 쓴다', () => {
    const days: Record<string, PeriodDay> = {}
    markRange(days, '2026-06-01', 5)
    const pred = predict(getRuns(days), SETTINGS)!
    expect(pred.avgCycle).toBe(28)
    expect(pred.basedOnCycles).toBe(0)
    expect(pred.nextStarts[0]).toBe('2026-06-29')
  })

  it('기록 누락으로 생긴 극단 주기는 평균에서 제외한다', () => {
    const days: Record<string, PeriodDay> = {}
    markRange(days, '2026-01-01', 5)
    markRange(days, '2026-05-01', 5) // 120일 간격 — 무시돼야 함
    markRange(days, '2026-05-29', 5) // 28일
    const pred = predict(getRuns(days), SETTINGS)!
    expect(pred.basedOnCycles).toBe(1)
    expect(pred.avgCycle).toBe(28)
  })

  it('기록이 없으면 null', () => {
    expect(predict(getRuns({}), SETTINGS)).toBeNull()
  })
})

describe('getStatus', () => {
  const runs = getRuns(fixture())
  const pred = predict(runs, SETTINGS)

  it('생리 중: 주기 일차와 단계', () => {
    const s = getStatus('2026-05-27', runs, pred, SETTINGS)
    expect(s.kind).toBe('onPeriod')
    expect(s.cycleDay).toBe(2)
    expect(s.phase).toBe('menstrual')
  })

  it('배란 예정일', () => {
    const s = getStatus('2026-06-10', runs, pred, SETTINGS)
    expect(s.kind).toBe('waiting')
    expect(s.phase).toBe('ovulation')
  })

  it('가임기와 황체기', () => {
    expect(getStatus('2026-06-06', runs, pred, SETTINGS).phase).toBe('fertile')
    expect(getStatus('2026-06-15', runs, pred, SETTINGS).phase).toBe('luteal')
    expect(getStatus('2026-06-15', runs, pred, SETTINGS).daysToNext).toBe(9)
  })

  it('예정일 초과 시 지연으로 표시', () => {
    const s = getStatus('2026-06-27', runs, pred, SETTINGS)
    expect(s.kind).toBe('late')
    expect(s.lateDays).toBe(3)
  })

  it('기록 없으면 noData', () => {
    const s = getStatus('2026-06-27', [], null, SETTINGS)
    expect(s.kind).toBe('noData')
  })
})

describe('buildDayMap', () => {
  const days = fixture()
  const runs = getRuns(days)
  const pred = predict(runs, SETTINGS)
  const map = buildDayMap(days, runs, pred, SETTINGS, '2026-06-15')

  it('실제 생리일이 최우선', () => {
    expect(map.get('2026-05-26')).toBe('period')
  })

  it('예측 생리일은 미래만', () => {
    expect(map.get('2026-06-24')).toBe('predicted')
    expect(map.get('2026-06-28')).toBe('predicted') // 시작 + 4 (avgPeriod 5)
    expect(map.get('2026-06-29')).toBeUndefined()
  })

  it('예측 배란일과 가임기', () => {
    expect(map.get('2026-06-10')).toBe('ovulation')
    expect(map.get('2026-06-05')).toBe('fertile')
    expect(map.get('2026-06-11')).toBe('fertile')
  })

  it('지난 주기 가임기는 실제 시작일로 역산', () => {
    // 03-29 시작 주기의 배란 추정 = 03-29 − 14 = 03-15
    expect(map.get('2026-03-15')).toBe('ovulation')
    expect(map.get('2026-03-10')).toBe('fertile')
  })
})

describe('cycleSummaries', () => {
  it('최신 주기가 먼저, 마지막은 진행 중', () => {
    const runs = getRuns(fixture())
    const pred = predict(runs, SETTINGS)
    const sums = cycleSummaries(runs, pred, SETTINGS)
    expect(sums).toHaveLength(4)
    expect(sums[0].ongoing).toBe(true)
    expect(sums[0].cycleLen).toBeNull()
    expect(sums[0].predictedLen).toBe(29)
    expect(sums[1].start).toBe('2026-04-27')
    expect(sums[1].cycleLen).toBe(29)
    expect(sums[1].ovulationIdx).toBe(15) // 29 − 14
  })
})
