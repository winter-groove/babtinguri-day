import { useApp } from '../App'
import { formatFull } from '../lib/dates'
import { tipFor } from '../lib/tips'
import { PHASE_LABEL } from '../lib/cycle'
import {
  FLOW_OPTIONS,
  MED_OPTIONS,
  MOOD_OPTIONS,
  SYMPTOM_OPTIONS,
  emojiOf,
  labelOf,
} from '../lib/constants'
import CycleRing from './CycleRing'
import WeekStrip from './WeekStrip'
import PastPeriodSheet from './PastPeriodSheet'
import { DropIcon, PlusIcon } from './Icons'
import { useState } from 'react'

export default function HomeTab() {
  const { today, status, pred, data, runs, openDay, startPeriod, endPeriod } = useApp()
  const [pastOpen, setPastOpen] = useState(false)

  const todayLog = data.dayLogs[today]
  const todayPeriod = data.periodDays[today]
  const chips: string[] = []
  if (todayPeriod) {
    const f = FLOW_OPTIONS.find((o) => o.value === todayPeriod.flow)
    if (f) chips.push(`🩸 생리 · ${f.label}`)
  }
  todayLog?.moods?.forEach((id) =>
    chips.push(`${emojiOf(MOOD_OPTIONS, id)} ${labelOf(MOOD_OPTIONS, id)}`)
  )
  todayLog?.symptoms?.forEach((id) =>
    chips.push(`${emojiOf(SYMPTOM_OPTIONS, id)} ${labelOf(SYMPTOM_OPTIONS, id)}`)
  )
  if (typeof todayLog?.temp === 'number') chips.push(`🌡️ ${todayLog.temp}°C`)
  if (todayLog?.water) chips.push(`🥤 물 ${todayLog.water}잔`)
  todayLog?.meds?.forEach((id) =>
    chips.push(`${emojiOf(MED_OPTIONS, id)} ${labelOf(MED_OPTIONS, id)}`)
  )
  if (todayLog?.note) chips.push('📝 메모')

  return (
    <main className="screen">
      <header className="home-head">
        <h1>오늘</h1>
        <span className="muted small">{formatFull(today)}</span>
      </header>

      <WeekStrip />

      <section className="card ring-card">
        <CycleRing />
        <div className="action-row">
          {status.kind === 'onPeriod' ? (
            <button className="btn btn-ghost" onClick={endPeriod}>
              <DropIcon /> 오늘로 생리 끝
            </button>
          ) : (
            <button className="btn btn-primary" onClick={startPeriod}>
              <DropIcon /> 생리 시작
            </button>
          )}
          <button className="btn btn-plain" onClick={() => openDay(today)}>
            <PlusIcon /> 오늘 기록
          </button>
        </div>
      </section>

      {runs.length < 3 && (
        <div className="banner tipbox">
          <span>
            📅 예전에 쓰던 앱이나 수첩의 <b>지난 생리 기록</b>을 옮겨 적으면 예측이 훨씬 정확해져요.
            {pred && pred.basedOnCycles === 0 && ' 지금은 설정한 기본 주기로 예측 중이에요.'}
          </span>
          <button className="banner-btn" onClick={() => setPastOpen(true)}>
            지난 기록 추가하기
          </button>
        </div>
      )}

      {status.kind === 'waiting' && status.daysToNext !== null && status.daysToNext <= 3 && (
        <div className="banner notice">
          {status.daysToNext === 0
            ? '🩸 오늘 생리 예정일이에요. 시작되면 "생리 시작" 버튼을 눌러 주세요.'
            : `🩸 다음 생리가 ${status.daysToNext === 1 ? '내일' : `${status.daysToNext}일 후`} 시작될 것으로 예측돼요. 생리용품을 미리 챙겨두면 좋아요.`}
        </div>
      )}

      {status.kind === 'late' && (
        <div className="banner late">
          예정일보다 {status.lateDays}일 지났어요. 생리가 시작됐다면 잊지 말고 기록해 주세요.
          주기는 스트레스나 컨디션에 따라 자연스럽게 달라질 수 있어요.
        </div>
      )}

      {pred?.irregular && (
        <div className="banner irregular">
          최근 주기 편차가 커서(±{Math.round(pred.stdDev!)}일) 예측 정확도가 낮을 수 있어요.
          꾸준히 기록할수록 예측이 정교해져요.
        </div>
      )}

      {chips.length > 0 && (
        <section className="card">
          <h2 className="card-title">오늘의 기록</h2>
          <div className="today-chips">
            {chips.map((c) => (
              <span key={c} className="mini-chip">
                {c}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="card tip-card">
        <div className="tip-head">
          <h2 className="card-title" style={{ margin: 0 }}>
            오늘의 팁
          </h2>
          {status.kind !== 'noData' && (
            <span className={`phase-chip ${status.phase}`}>{PHASE_LABEL[status.phase]}</span>
          )}
        </div>
        <p>{tipFor(status.kind === 'noData' ? 'follicular' : status.phase, today)}</p>
      </section>

      <p className="disclaimer">
        예측은 기록을 바탕으로 한 추정이며 피임이나 의료적 판단의 근거로 사용할 수 없어요.
      </p>

      {pastOpen && <PastPeriodSheet onClose={() => setPastOpen(false)} />}
    </main>
  )
}
