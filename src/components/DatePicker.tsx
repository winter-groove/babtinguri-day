import { useState } from 'react'
import type { DateKey } from '../types'
import { fromKey, monthGrid, monthOf, WEEKDAYS_KO } from '../lib/dates'

type Props = {
  value: DateKey | ''
  max: DateKey
  onChange: (key: DateKey) => void
}

/**
 * 시트 안에서 쓰는 인앱 날짜 선택기.
 * 브라우저 기본 date 입력의 팝업은 위치를 제어할 수 없어 좁은 화면에서 잘려 나가므로
 * 달력을 직접 그린다.
 */
export default function DatePicker({ value, max, onChange }: Props) {
  const [{ year, month }, setYM] = useState(() => monthOf(value || max))

  const move = (delta: number) => {
    setYM(({ year, month }) => {
      const d = new Date(year, month - 1 + delta, 1, 12)
      return { year: d.getFullYear(), month: d.getMonth() + 1 }
    })
  }

  // 다음 달 전체가 max 이후면 이동할 이유가 없다
  const nextDisabled = `${year}-${String(month).padStart(2, '0')}` >= max.slice(0, 7)

  return (
    <div className="dp">
      <div className="dp-head">
        <button type="button" onClick={() => move(-1)} aria-label="이전 달">
          ‹
        </button>
        <span>
          {year}년 {month}월
        </span>
        <button type="button" onClick={() => move(1)} disabled={nextDisabled} aria-label="다음 달">
          ›
        </button>
      </div>

      <div className="dp-grid">
        {WEEKDAYS_KO.map((w, i) => (
          <div key={w} className={`dp-wd${i === 0 ? ' sun' : ''}`}>
            {w}
          </div>
        ))}
        {monthGrid(year, month)
          .flat()
          .map((k) => {
            const d = fromKey(k)
            const inMonth = d.getMonth() + 1 === month
            return (
              <button
                key={k}
                type="button"
                className={`dp-cell${inMonth ? '' : ' dim'}${k === value ? ' sel' : ''}`}
                disabled={k > max}
                aria-pressed={k === value}
                onClick={() => onChange(k)}
              >
                {d.getDate()}
              </button>
            )
          })}
      </div>
    </div>
  )
}
