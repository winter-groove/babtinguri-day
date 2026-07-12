import { useState } from 'react'
import { useApp } from '../App'
import { addDays, diffDays, formatMD } from '../lib/dates'
import Sheet from './Sheet'
import Stepper from './Stepper'

/** 지난 생리를 시작일 + 기간으로 한 번에 등록/삭제하는 시트 */
export default function PastPeriodSheet({ onClose }: { onClose: () => void }) {
  const { data, today, runs, addPeriodRun, deleteRun } = useApp()
  const [start, setStart] = useState('')
  const [length, setLength] = useState(data.settings.periodLength)

  const overlapping =
    start !== '' &&
    runs.some((r) => {
      const end = addDays(start, length - 1)
      return start <= r.end && end >= r.start
    })

  const valid = start !== '' && start <= today && !overlapping

  const submit = () => {
    if (!valid) return
    addPeriodRun(start, length)
    setStart('')
    setLength(data.settings.periodLength)
  }

  // 최근 기록이 먼저 보이도록
  const recent = [...runs].reverse()

  return (
    <Sheet
      title="지난 생리 기록"
      onClose={onClose}
      footer={
        <button
          className="btn btn-primary"
          style={{ width: '100%' }}
          disabled={!valid}
          onClick={submit}
        >
          이 기간 추가하기
        </button>
      }
    >
      <p className="future-note">
        예전에 쓰던 앱이나 수첩의 기록을 옮겨 적어보세요. 지난 주기가 쌓일수록 다음 생리 예측이
        정확해져요. <b>시작일과 며칠 했는지</b>만 넣으면 돼요.
      </p>

      <section className="log-section">
        <h4>📅 생리 시작일</h4>
        <input
          type="date"
          className="date-input"
          max={today}
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </section>

      <section className="log-section">
        <h4>🩸 며칠 했나요?</h4>
        <div className="num-row">
          <Stepper label="생리 기간" value={length} min={1} max={10} onChange={setLength} />
          {start !== '' && (
            <span className="muted small">
              {formatMD(start)} ~ {formatMD(addDays(start, length - 1))}
            </span>
          )}
        </div>
        {overlapping && (
          <p className="small" style={{ color: 'var(--pink-strong)', marginTop: 8 }}>
            이미 기록된 생리 기간과 겹쳐요. 날짜를 확인해 주세요.
          </p>
        )}
      </section>

      <section className="log-section">
        <h4>📖 기록된 생리 ({runs.length}회)</h4>
        {recent.length === 0 ? (
          <p className="empty-note" style={{ padding: '8px 0' }}>
            아직 기록된 생리가 없어요.
          </p>
        ) : (
          recent.map((r, i) => {
            const prev = recent[i + 1]
            const cycleLen = prev ? diffDays(prev.start, r.start) : null
            return (
              <div key={r.start} className="run-row">
                <div>
                  <b>{formatMD(r.start)}</b>
                  <span className="muted small">
                    {' '}
                    · {r.length}일간
                    {cycleLen !== null && cycleLen >= 15 && cycleLen <= 90 && ` · 주기 ${cycleLen}일`}
                  </span>
                </div>
                <button
                  className="run-del"
                  onClick={() => {
                    if (window.confirm(`${formatMD(r.start)}~${formatMD(r.end)} 기록을 삭제할까요?`)) {
                      deleteRun(r)
                    }
                  }}
                  aria-label={`${formatMD(r.start)} 생리 기록 삭제`}
                >
                  삭제
                </button>
              </div>
            )
          })
        )}
      </section>
    </Sheet>
  )
}
