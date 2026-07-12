/** "YYYY-MM-DD" 형식의 로컬 날짜 키 — 문자열 비교가 곧 날짜 비교가 된다 */
export type DateKey = string

export type FlowLevel = 1 | 2 | 3 | 4 // 1 점상 출혈 · 2 적음 · 3 보통 · 4 많음

export interface PeriodDay {
  flow: FlowLevel
  /** "생리 시작" 버튼이 예상 기간만큼 자동으로 채운 날 (직접 기록과 구분) */
  auto?: boolean
}

export interface DayLog {
  moods?: string[]
  symptoms?: string[]
  discharge?: string
  sex?: string[]
  /** 기초체온 (°C) */
  temp?: number
  /** 수분 섭취 (잔) */
  water?: number
  /** 복용약 */
  meds?: string[]
  note?: string
}

export type Theme = 'system' | 'light' | 'dark'

export interface Settings {
  /** 기록이 부족할 때 쓰는 기본 주기 길이 (일) */
  cycleLength: number
  /** 기본 생리 기간 (일) */
  periodLength: number
  /** 황체기 길이 — 배란일 = 다음 생리 예정일 − 황체기 */
  lutealLength: number
  theme: Theme
}

/** PIN 잠금 — PIN 원문은 저장하지 않고 salt + SHA-256 해시만 보관 */
export interface PinLock {
  salt: string
  hash: string
}

export interface AppData {
  version: 1
  onboarded: boolean
  settings: Settings
  periodDays: Record<DateKey, PeriodDay>
  dayLogs: Record<DateKey, DayLog>
  lock?: PinLock
}
