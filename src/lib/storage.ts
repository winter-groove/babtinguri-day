import type { AppData, Settings } from '../types'

const STORAGE_KEY = 'saedal.v1'
/** 개명 전(마이사이클/밥팅구리의 그날 시절) 저장 키 — 발견 시 새 키로 자동 이전 */
const LEGACY_STORAGE_KEY = 'mycycle.v1'

export const DEFAULT_SETTINGS: Settings = {
  cycleLength: 28,
  periodLength: 5,
  lutealLength: 14,
  theme: 'system',
}

export function defaults(): AppData {
  return {
    version: 1,
    onboarded: false,
    settings: { ...DEFAULT_SETTINGS },
    periodDays: {},
    dayLogs: {},
  }
}

function isValidData(x: unknown): x is AppData {
  if (typeof x !== 'object' || x === null) return false
  const d = x as Record<string, unknown>
  return (
    d.version === 1 &&
    typeof d.settings === 'object' &&
    d.settings !== null &&
    typeof d.periodDays === 'object' &&
    d.periodDays !== null &&
    typeof d.dayLogs === 'object' &&
    d.dayLogs !== null
  )
}

export function load(): AppData {
  try {
    let raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
      if (legacy) {
        localStorage.setItem(STORAGE_KEY, legacy)
        localStorage.removeItem(LEGACY_STORAGE_KEY)
        raw = legacy
      }
    }
    if (!raw) return defaults()
    const parsed: unknown = JSON.parse(raw)
    if (!isValidData(parsed)) return defaults()
    return {
      ...defaults(),
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
    }
  } catch {
    return defaults()
  }
}

export function save(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // 저장 공간 부족 등 — 앱 동작은 계속
  }
}

export function exportJSON(data: AppData): string {
  return JSON.stringify({ app: 'saedal', exported: true, ...data }, null, 2)
}

export function parseImport(text: string): AppData | null {
  try {
    const parsed: unknown = JSON.parse(text)
    if (!isValidData(parsed)) return null
    return {
      ...defaults(),
      ...parsed,
      onboarded: true,
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
    }
  } catch {
    return null
  }
}
