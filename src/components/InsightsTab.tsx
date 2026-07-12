import { useMemo } from 'react'
import { useApp } from '../App'
import { addDays, diffDays, formatMD } from '../lib/dates'
import { cycleLengths, cycleSummaries } from '../lib/cycle'
import { SYMPTOM_OPTIONS } from '../lib/constants'
import CycleChart, { type ChartCycle } from './CycleChart'

const NORMAL_MIN = 21
const NORMAL_MAX = 35

export default function InsightsTab() {
  const { data, runs, pred, status, today } = useApp()

  const chartCycles: ChartCycle[] = useMemo(() => {
    const out: ChartCycle[] = []
    for (let i = 1; i < runs.length; i++) {
      const len = diffDays(runs[i - 1].start, runs[i].start)
      if (len >= 15 && len <= 90) out.push({ start: runs[i - 1].start, len })
    }
    return out
  }, [runs])

  const summaries = useMemo(
    () => cycleSummaries(runs, pred, data.settings),
    [runs, pred, data.settings]
  )

  const symptomStats = useMemo(() => {
    const from = addDays(today, -90)
    const counts = new Map<string, number>()
    for (const [k, log] of Object.entries(data.dayLogs)) {
      if (k < from || k > today) continue
      for (const s of log.symptoms ?? []) counts.set(s, (counts.get(s) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, count]) => ({
        id,
        label: SYMPTOM_OPTIONS.find((o) => o.id === id)?.label ?? id,
        emoji: SYMPTOM_OPTIONS.find((o) => o.id === id)?.emoji ?? '',
        count,
      }))
  }, [data.dayLogs, today])

  const maxSymptom = symptomStats[0]?.count ?? 1
  const lens = cycleLengths(runs)
  const inNormal = pred && pred.avgCycle >= NORMAL_MIN && pred.avgCycle <= NORMAL_MAX

  return (
    <main className="screen">
      <header className="home-head">
        <h1>분석</h1>
      </header>

      <div className="stat-grid">
        <div className="stat-tile">
          <span className="stat-label">평균 주기</span>
          <span className="stat-value">
            {pred ? pred.avgCycle : '–'}
            <span className="unit">일</span>
          </span>
          {pred && pred.basedOnCycles > 0 ? (
            <span className={`badge${inNormal ? '' : ' warn'}`}>
              {inNormal ? '일반적 범위' : '범위 밖'}
            </span>
          ) : (
            <span className="stat-sub">기본값 사용 중</span>
          )}
        </div>
        <div className="stat-tile">
          <span className="stat-label">평균 생리 기간</span>
          <span className="stat-value">
            {pred ? pred.avgPeriod : '–'}
            <span className="unit">일</span>
          </span>
          <span className="stat-sub">최근 {Math.min(runs.length, 6)}회 기준</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">주기 변동</span>
          <span className="stat-value">
            {pred?.stdDev !== null && pred?.stdDev !== undefined ? (
              <>
                ±{pred.stdDev.toFixed(1)}
                <span className="unit">일</span>
              </>
            ) : (
              '–'
            )}
          </span>
          {pred?.stdDev != null && (
            <span className={`badge${pred.irregular ? ' warn' : ''}`}>
              {pred.irregular ? '불규칙한 편' : '규칙적인 편'}
            </span>
          )}
        </div>
        <div className="stat-tile">
          <span className="stat-label">다음 생리</span>
          <span className="stat-value">
            {status.kind === 'late'
              ? `D+${status.lateDays}`
              : status.daysToNext != null
                ? status.daysToNext === 0
                  ? 'D-Day'
                  : `D-${status.daysToNext}`
                : '–'}
          </span>
          {status.nextStart && <span className="stat-sub">{formatMD(status.nextStart)} 예정</span>}
        </div>
      </div>

      <section className="card">
        <h2 className="card-title">주기 길이 변화</h2>
        {chartCycles.length >= 2 ? (
          <CycleChart cycles={chartCycles} />
        ) : (
          <p className="empty-note">
            완결된 주기가 2개 이상 쌓이면
            <br />
            주기 길이 변화를 차트로 보여드려요.
          </p>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">주기 히스토리</h2>
        {summaries.length === 0 ? (
          <p className="empty-note">아직 생리 기록이 없어요. 첫 기록을 남겨보세요!</p>
        ) : (
          summaries.slice(0, 12).map((s) => {
            const len = s.cycleLen ?? s.predictedLen ?? data.settings.cycleLength
            const scale = Math.min(1, len / 45)
            const pw = (s.periodLen / len) * 100
            const ow = s.ovulationIdx != null ? (s.ovulationIdx / len) * 100 : null
            return (
              <div key={s.start} className="history-row">
                <div className="history-meta">
                  <b>{formatMD(s.start)} 시작</b>
                  <span className="len">
                    {s.ongoing
                      ? `진행 중 · ${diffDays(s.start, today) + 1}일차`
                      : `주기 ${s.cycleLen}일 · 생리 ${s.periodLen}일`}
                  </span>
                </div>
                <div
                  className={`cycle-bar${s.ongoing ? ' ongoing' : ''}`}
                  style={{ width: `${scale * 100}%` }}
                >
                  <span className="cb-seg cb-period" style={{ left: 0, width: `${pw}%` }} />
                  {ow != null && (
                    <>
                      <span
                        className="cb-seg cb-fertile"
                        style={{ left: `${ow - (5 / len) * 100}%`, width: `${(7 / len) * 100}%` }}
                      />
                      <span
                        className="cb-seg cb-ovu"
                        style={{ left: `${ow}%`, width: `${(1 / len) * 100}%` }}
                      />
                    </>
                  )}
                </div>
              </div>
            )
          })
        )}
      </section>

      <section className="card">
        <h2 className="card-title">자주 기록한 증상 (최근 90일)</h2>
        {symptomStats.length === 0 ? (
          <p className="empty-note">증상을 기록하면 어떤 증상이 잦은지 알려드려요.</p>
        ) : (
          symptomStats.map((s) => (
            <div key={s.id} className="freq-row">
              <span className="name">
                {s.emoji} {s.label}
              </span>
              <div className="freq-bar">
                <div className="freq-fill" style={{ width: `${(s.count / maxSymptom) * 100}%` }} />
              </div>
              <span className="freq-count">{s.count}회</span>
            </div>
          ))
        )}
      </section>

      <p className="disclaimer">
        {lens.length > 0 && `완결 주기 ${lens.length}개 기록 기준. `}
        이 분석은 참고용 정보이며 의료적 조언이 아니에요. 주기가 계속 불규칙하거나 통증이 심하다면
        전문의와 상담해 주세요.
      </p>
    </main>
  )
}
