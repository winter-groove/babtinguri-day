import { useState } from 'react'
import { useApp } from '../App'
import { fromKey, monthGrid, monthOf, toKey, WEEKDAYS_KO } from '../lib/dates'
import PastPeriodSheet from './PastPeriodSheet'

export default function CalendarTab() {
  const { today, dayMap, data, openDay } = useApp()
  const [{ year, month }, setYM] = useState(() => monthOf(today))
  const [pastOpen, setPastOpen] = useState(false)

  const move = (delta: number) => {
    setYM(({ year, month }) => {
      const d = new Date(year, month - 1 + delta, 1, 12)
      return { year: d.getFullYear(), month: d.getMonth() + 1 }
    })
  }

  const weeks = monthGrid(year, month)

  return (
    <main className="screen">
      <div className="cal-head">
        <h2>
          {year}년 {month}월
        </h2>
        <div className="cal-nav">
          <button onClick={() => move(-1)} aria-label="이전 달">
            ‹
          </button>
          <button className="today-btn" onClick={() => setYM(monthOf(today))}>
            오늘
          </button>
          <button onClick={() => move(1)} aria-label="다음 달">
            ›
          </button>
        </div>
      </div>

      <section className="card">
        <div className="cal-grid">
          {WEEKDAYS_KO.map((w, i) => (
            <div key={w} className={`cal-wd${i === 0 ? ' sun' : ''}`}>
              {w}
            </div>
          ))}
          {weeks.flat().map((k) => {
            const d = fromKey(k)
            const inMonth = d.getMonth() + 1 === month
            const kind = dayMap.get(k)
            const isToday = k === today
            const hasLog = Boolean(data.dayLogs[k])
            return (
              <button
                key={k}
                className={`cal-cell${inMonth ? '' : ' dim'}${isToday ? ' today' : ''}`}
                onClick={() => openDay(k)}
                aria-label={`${toKey(d)} 상세`}
              >
                <span className={`daynum${kind ? ` k-${kind}` : ''}`}>{d.getDate()}</span>
                <span className={`log-dot${hasLog ? '' : ' empty'}`} />
              </button>
            )
          })}
        </div>
        <div className="legend">
          <span>
            <i className="lg-swatch lg-period" /> 생리
          </span>
          <span>
            <i className="lg-swatch lg-predicted" /> 생리 예정
          </span>
          <span>
            <i className="lg-swatch lg-fertile" /> 가임기
          </span>
          <span>
            <i className="lg-swatch lg-ovulation" /> 배란일(예측)
          </span>
        </div>
      </section>

      <button className="settings-btn" onClick={() => setPastOpen(true)}>
        📅 지난 생리 기록 추가
      </button>

      <p className="disclaimer">
        날짜를 누르면 그날의 생리·증상을 기록하거나 수정할 수 있어요. 가임기·배란일은 추정치이며
        피임 목적으로 사용할 수 없어요.
      </p>

      {pastOpen && <PastPeriodSheet onClose={() => setPastOpen(false)} />}
    </main>
  )
}
