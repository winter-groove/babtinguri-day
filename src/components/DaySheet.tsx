import { useApp } from '../App'
import type { DateKey } from '../types'
import { formatFull, formatMD } from '../lib/dates'
import {
  DISCHARGE_OPTIONS,
  FLOW_OPTIONS,
  MED_OPTIONS,
  MOOD_OPTIONS,
  SEX_OPTIONS,
  SYMPTOM_OPTIONS,
  type ChipOption,
} from '../lib/constants'
import Sheet from './Sheet'
import Stepper from './Stepper'

function toggle(list: string[] | undefined, id: string): string[] {
  const cur = list ?? []
  return cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
}

function ChipGroup({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string
  options: ChipOption[]
  selected: string[]
  onToggle: (id: string) => void
}) {
  return (
    <section className="log-section">
      <h4>{title}</h4>
      <div className="chip-row">
        {options.map((o) => (
          <button
            key={o.id}
            className={`chip${selected.includes(o.id) ? ' on' : ''}`}
            aria-pressed={selected.includes(o.id)}
            onClick={() => onToggle(o.id)}
          >
            <span>{o.emoji}</span> {o.label}
          </button>
        ))}
      </div>
    </section>
  )
}

export default function DaySheet({ date, onClose }: { date: DateKey; onClose: () => void }) {
  const { data, today, runs, dayMap, setPeriodDay, deleteRun, updateLog } = useApp()

  const isFuture = date > today
  const periodDay = data.periodDays[date]
  const log = data.dayLogs[date] ?? {}
  const run = runs.find((r) => r.start <= date && date <= r.end)
  const kind = dayMap.get(date)

  if (isFuture) {
    return (
      <Sheet title={formatFull(date)} onClose={onClose}>
        <div className="future-note">
          {kind === 'predicted' && <>이날은 <b>생리 예정일</b>로 예측돼요.</>}
          {kind === 'fertile' && <>이날은 <b>가임기</b>로 예측돼요.</>}
          {kind === 'ovulation' && <>이날은 <b>배란 예정일</b>로 예측돼요.</>}
          {!kind && <>아직 오지 않은 날짜예요.</>}
          {' '}기록은 당일부터 남길 수 있어요.
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet
      title={formatFull(date)}
      onClose={onClose}
      footer={
        <button className="btn btn-primary" style={{ width: '100%' }} onClick={onClose}>
          완료
        </button>
      }
    >
      <section className="log-section">
        <h4>🩸 생리량</h4>
        <div className="chip-row">
          <button
            className={`chip${!periodDay ? ' on' : ''}`}
            aria-pressed={!periodDay}
            onClick={() => setPeriodDay(date, null)}
          >
            기록 없음
          </button>
          {FLOW_OPTIONS.map((o) => (
            <button
              key={o.value}
              className={`chip${periodDay?.flow === o.value ? ' on' : ''}`}
              aria-pressed={periodDay?.flow === o.value}
              onClick={() => setPeriodDay(date, o.value)}
            >
              <span>{o.emoji}</span> {o.label}
            </button>
          ))}
        </div>
        {run && (
          <p className="small" style={{ marginTop: 10 }}>
            <button
              className="danger-link"
              onClick={() => {
                if (window.confirm(`${formatMD(run.start)}~${formatMD(run.end)} 생리 기록 전체를 삭제할까요?`)) {
                  deleteRun(run)
                }
              }}
            >
              이 생리 기록 전체 삭제 ({formatMD(run.start)}~{formatMD(run.end)})
            </button>
          </p>
        )}
      </section>

      <ChipGroup
        title="😊 기분"
        options={MOOD_OPTIONS}
        selected={log.moods ?? []}
        onToggle={(id) => updateLog(date, { moods: toggle(log.moods, id) })}
      />

      <ChipGroup
        title="🤒 증상"
        options={SYMPTOM_OPTIONS}
        selected={log.symptoms ?? []}
        onToggle={(id) => updateLog(date, { symptoms: toggle(log.symptoms, id) })}
      />

      <section className="log-section">
        <h4>💧 분비물</h4>
        <div className="chip-row">
          {DISCHARGE_OPTIONS.map((o) => (
            <button
              key={o.id}
              className={`chip${log.discharge === o.id ? ' teal-on' : ''}`}
              aria-pressed={log.discharge === o.id}
              onClick={() =>
                updateLog(date, { discharge: log.discharge === o.id ? undefined : o.id })
              }
            >
              <span>{o.emoji}</span> {o.label}
            </button>
          ))}
        </div>
      </section>

      <ChipGroup
        title="💞 관계 · 성욕"
        options={SEX_OPTIONS}
        selected={log.sex ?? []}
        onToggle={(id) => updateLog(date, { sex: toggle(log.sex, id) })}
      />

      <section className="log-section">
        <h4>🌡️ 기초체온</h4>
        <div className="num-row">
          <input
            type="number"
            inputMode="decimal"
            step="0.05"
            min="34"
            max="42"
            placeholder="36.50"
            className="temp-input"
            value={log.temp ?? ''}
            onChange={(e) =>
              updateLog(date, {
                temp: e.target.value === '' ? undefined : Number(e.target.value),
              })
            }
          />
          <span className="muted small">°C · 아침에 일어나자마자 잰 값</span>
        </div>
      </section>

      <section className="log-section">
        <h4>🥤 수분 섭취</h4>
        <div className="num-row">
          <Stepper
            label="수분 섭취"
            value={log.water ?? 0}
            min={0}
            max={12}
            unit="잔"
            onChange={(v) => updateLog(date, { water: v > 0 ? v : undefined })}
          />
          <span className="muted small">물 한 잔 ≈ 250ml</span>
        </div>
      </section>

      <ChipGroup
        title="💊 복용약"
        options={MED_OPTIONS}
        selected={log.meds ?? []}
        onToggle={(id) => updateLog(date, { meds: toggle(log.meds, id) })}
      />

      <section className="log-section">
        <h4>📝 메모</h4>
        <textarea
          className="note-input"
          placeholder="오늘의 몸 상태, 특이사항을 자유롭게 남겨보세요"
          value={log.note ?? ''}
          onChange={(e) => updateLog(date, { note: e.target.value })}
        />
      </section>
    </Sheet>
  )
}
