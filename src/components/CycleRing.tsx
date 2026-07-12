import { useApp } from '../App'
import { diffDays, formatMD } from '../lib/dates'
import { PHASE_LABEL } from '../lib/cycle'

const SIZE = 280
const CX = SIZE / 2
const CY = SIZE / 2
const R = 122
const STROKE = 15

/** frac 0~1, 12시 방향 시작 시계방향 */
function point(frac: number, r: number = R): [number, number] {
  const a = 2 * Math.PI * frac - Math.PI / 2
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)]
}

function arcPath(from: number, to: number): string {
  const [x0, y0] = point(from)
  const [x1, y1] = point(Math.min(to, from + 0.9999))
  const large = to - from > 0.5 ? 1 : 0
  return `M ${x0} ${y0} A ${R} ${R} 0 ${large} 1 ${x1} ${y1}`
}

const PHASE_EMOJI: Record<string, string> = {
  menstrual: '🩸',
  follicular: '🌱',
  fertile: '🌊',
  ovulation: '⭐',
  luteal: '🌙',
}

export default function CycleRing() {
  const { status, pred, runs, today, data } = useApp()

  const luteal = data.settings.lutealLength
  const avgCycle = pred?.avgCycle ?? data.settings.cycleLength
  const avgPeriod = pred?.avgPeriod ?? data.settings.periodLength

  // 링 구간 (주기 내 위치를 0~1로)
  const periodFrac: [number, number] = [0, avgPeriod / avgCycle]
  const ovuIdx = avgCycle - luteal // 0-기반 배란일 인덱스
  const fertileFrac: [number, number] = [
    Math.max(0, (ovuIdx - 5) / avgCycle),
    Math.min(1, (ovuIdx + 2) / avgCycle),
  ]
  const ovuFrac = (ovuIdx + 0.5) / avgCycle

  const lastRun = runs.length ? runs[runs.length - 1] : null
  const cycleDay = lastRun ? diffDays(lastRun.start, today) + 1 : 0
  const dayFrac = Math.min(0.999, Math.max(0.001, (cycleDay - 0.5) / avgCycle))
  const [dx, dy] = point(dayFrac)
  const [ox, oy] = point(ovuFrac)

  const hasData = status.kind !== 'noData'

  let kicker = ''
  let big = ''
  let bigTeal = false
  let sub = ''
  if (status.kind === 'onPeriod') {
    kicker = '생리'
    big = `${diffDays(status.run!.start, today) + 1}일차`
    sub = `다음 생리 ${formatMD(status.nextStart!)} 예정`
  } else if (status.kind === 'late') {
    kicker = '생리 예정일 지남'
    big = `D+${status.lateDays}`
    sub = `${formatMD(status.nextStart!)} 예정이었어요`
  } else if (status.kind === 'waiting') {
    kicker = '다음 생리까지'
    big = status.daysToNext === 0 ? 'D-Day' : `D-${status.daysToNext}`
    bigTeal = status.phase === 'fertile' || status.phase === 'ovulation'
    sub = `${formatMD(status.nextStart!)} 예정 · 주기 ${status.cycleDay}일차`
  }

  return (
    <div className="ring-wrap">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="chart-svg" role="img" aria-label="주기 링">
        {/* 트랙 */}
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--track)" strokeWidth={STROKE} />
        {hasData && (
          <>
            {/* 가임기 구간 */}
            <path
              d={arcPath(fertileFrac[0], fertileFrac[1])}
              fill="none"
              stroke="var(--teal)"
              strokeOpacity="0.45"
              strokeWidth={STROKE}
              strokeLinecap="round"
            />
            {/* 생리 구간 */}
            <path
              d={arcPath(periodFrac[0], periodFrac[1])}
              fill="none"
              stroke="var(--pink)"
              strokeWidth={STROKE}
              strokeLinecap="round"
            />
            {/* 배란일 마커 */}
            <circle cx={ox} cy={oy} r={STROKE / 2 + 1} fill="var(--teal-deep)" stroke="var(--card)" strokeWidth="2" />
            {/* 오늘 위치 */}
            <circle cx={dx} cy={dy} r={STROKE / 2 + 3} fill="var(--pink-strong)" stroke="var(--card)" strokeWidth="3" />
          </>
        )}
      </svg>
      <div className="ring-center">
        {hasData ? (
          <>
            <span className="ring-kicker">{kicker}</span>
            <span className={`ring-big${bigTeal ? ' teal' : ''}`}>{big}</span>
            <span className="ring-sub">{sub}</span>
            <span className={`phase-chip ${status.phase}`}>
              {PHASE_EMOJI[status.phase]} {PHASE_LABEL[status.phase]}
            </span>
          </>
        ) : (
          <>
            <span className="ring-big" style={{ fontSize: 26 }}>
              환영해요 👋
            </span>
            <span className="ring-sub">
              마지막 생리 시작일을 기록하면
              <br />
              다음 생리를 예측해 드려요
            </span>
          </>
        )}
      </div>
    </div>
  )
}
