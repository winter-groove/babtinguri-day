import { useState } from 'react'
import { useApp } from '../App'
import { DEFAULT_SETTINGS } from '../lib/storage'
import Stepper from './Stepper'

export default function Onboarding() {
  const { today, completeOnboarding } = useApp()
  const [lastStart, setLastStart] = useState('')
  const [periodLength, setPeriodLength] = useState(DEFAULT_SETTINGS.periodLength)
  const [cycleLength, setCycleLength] = useState(DEFAULT_SETTINGS.cycleLength)

  const settings = { ...DEFAULT_SETTINGS, cycleLength, periodLength }

  return (
    <main className="onboard">
      <div className="onboard-logo">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />
        <h1>새달</h1>
        <p>
          생리 주기를 기록하면 다음 생리와 가임기를
          <br />
          예측해 드려요. 3가지만 알려주세요!
        </p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="field">
          <label htmlFor="ob-date">마지막 생리 시작일</label>
          <input
            id="ob-date"
            type="date"
            max={today}
            value={lastStart}
            onChange={(e) => setLastStart(e.target.value)}
          />
        </div>
        <div className="setting-row" style={{ borderBottom: 'none', padding: 0 }}>
          <div className="setting-name">생리 기간</div>
          <Stepper label="생리 기간" value={periodLength} min={2} max={10} onChange={setPeriodLength} />
        </div>
        <div className="setting-row" style={{ borderBottom: 'none', padding: 0 }}>
          <div className="setting-name">주기 길이</div>
          <Stepper label="주기 길이" value={cycleLength} min={21} max={45} onChange={setCycleLength} />
        </div>
      </div>

      <div className="privacy-note">
        <span>🔒</span>
        <span>
          모든 기록은 <b>이 기기에만</b> 저장돼요. 서버 전송도, 회원가입도 없어요.
        </span>
      </div>

      <div className="privacy-note">
        <span>📅</span>
        <span>
          예전 기록이 있다면 시작한 뒤 <b>달력 → 지난 생리 기록 추가</b>에서 옮겨 적을 수 있어요.
        </span>
      </div>

      <button
        className="btn btn-primary"
        style={{ width: '100%' }}
        disabled={!lastStart}
        onClick={() => completeOnboarding(lastStart, settings)}
      >
        시작하기
      </button>
      <button className="skip-link" onClick={() => completeOnboarding(null, settings)}>
        기억나지 않아요 — 기록 없이 시작하기
      </button>
    </main>
  )
}
