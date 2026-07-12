import { useApp } from '../App'
import { addDays, fromKey, WEEKDAYS_KO } from '../lib/dates'

export default function WeekStrip() {
  const { today, dayMap, data, openDay } = useApp()
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 3))

  return (
    <div className="week-strip">
      {days.map((k) => {
        const d = fromKey(k)
        const kind = dayMap.get(k)
        const isToday = k === today
        const hasLog = Boolean(data.dayLogs[k])
        return (
          <button
            key={k}
            className={`week-cell${isToday ? ' today' : ''}`}
            onClick={() => openDay(k)}
            aria-label={`${d.getMonth() + 1}월 ${d.getDate()}일 기록`}
          >
            <span className="wd">{WEEKDAYS_KO[d.getDay()]}</span>
            <span className={`daynum${kind ? ` k-${kind}` : ''}`}>{d.getDate()}</span>
            <span className={`log-dot${hasLog ? '' : ' empty'}`} />
          </button>
        )
      })}
    </div>
  )
}
