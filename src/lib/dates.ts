import type { DateKey } from '../types'

const DAY_MS = 86_400_000

/** 정오 기준 Date — 시간대/서머타임 경계에서 날짜가 하루 밀리는 것을 방지 */
export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export function toKey(date: Date): DateKey {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayKey(): DateKey {
  return toKey(new Date())
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** a에서 b까지의 일수 — b가 미래면 양수 */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / DAY_MS)
}

export const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'] as const

export function formatMD(key: DateKey): string {
  const d = fromKey(key)
  return `${d.getMonth() + 1}월 ${d.getDate()}일`
}

export function formatFull(key: DateKey): string {
  const d = fromKey(key)
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS_KO[d.getDay()]})`
}

export function monthOf(key: DateKey): { year: number; month: number } {
  const d = fromKey(key)
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

/** 해당 월의 달력 그리드(일요일 시작, 6주) — 이웃 달 날짜 포함 */
export function monthGrid(year: number, month: number): DateKey[][] {
  const first = new Date(year, month - 1, 1, 12)
  let cur = addDays(toKey(first), -first.getDay())
  const weeks: DateKey[][] = []
  for (let w = 0; w < 6; w++) {
    const row: DateKey[] = []
    for (let i = 0; i < 7; i++) {
      row.push(cur)
      cur = addDays(cur, 1)
    }
    weeks.push(row)
  }
  return weeks
}
