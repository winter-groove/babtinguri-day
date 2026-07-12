import { useRef } from 'react'
import { useApp } from '../App'
import { exportJSON, parseImport } from '../lib/storage'
import Stepper from './Stepper'

export default function SettingsTab() {
  const { data, today, updateSettings, importAll, resetAll } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)

  const doExport = () => {
    const blob = new Blob([exportJSON(data)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `밥팅구리의그날-백업-${today}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const doImport = async (file: File) => {
    const text = await file.text()
    const parsed = parseImport(text)
    if (!parsed) {
      window.alert('가져올 수 없는 파일이에요. 밥팅구리의 그날에서 내보낸 JSON 백업 파일인지 확인해 주세요.')
      return
    }
    const periods = Object.keys(parsed.periodDays).length
    if (window.confirm(`백업 파일의 기록(생리일 ${periods}개)으로 현재 데이터를 완전히 교체할까요?`)) {
      importAll(parsed)
      window.alert('가져오기 완료!')
    }
  }

  const doReset = () => {
    if (window.confirm('모든 기록과 설정을 삭제할까요? 되돌릴 수 없어요.')) {
      if (window.confirm('정말로요? 내보내기로 백업하지 않았다면 데이터가 영구히 사라져요.')) {
        resetAll()
      }
    }
  }

  return (
    <main className="screen">
      <header className="home-head">
        <h1>설정</h1>
      </header>

      <section className="card">
        <h2 className="card-title">주기 기본값</h2>
        <div className="setting-row">
          <div>
            <div className="setting-name">주기 길이</div>
            <div className="setting-desc">생리 시작일부터 다음 시작일 전까지</div>
          </div>
          <Stepper
            label="주기 길이"
            value={data.settings.cycleLength}
            min={21}
            max={45}
            onChange={(v) => updateSettings({ cycleLength: v })}
          />
        </div>
        <div className="setting-row">
          <div>
            <div className="setting-name">생리 기간</div>
            <div className="setting-desc">평균적으로 며칠 동안 하는지</div>
          </div>
          <Stepper
            label="생리 기간"
            value={data.settings.periodLength}
            min={2}
            max={10}
            onChange={(v) => updateSettings({ periodLength: v })}
          />
        </div>
        <div className="setting-row">
          <div>
            <div className="setting-name">황체기 길이 (고급)</div>
            <div className="setting-desc">배란일 = 다음 생리 예정일 − 황체기</div>
          </div>
          <Stepper
            label="황체기 길이"
            value={data.settings.lutealLength}
            min={10}
            max={16}
            onChange={(v) => updateSettings({ lutealLength: v })}
          />
        </div>
        <p className="setting-desc" style={{ marginTop: 10 }}>
          기록이 쌓이면 위 기본값 대신 실제 기록의 평균이 자동으로 예측에 사용돼요.
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">데이터</h2>
        <div className="settings-stack">
          <button className="settings-btn" onClick={doExport}>
            📤 백업 내보내기 (JSON)
          </button>
          <button className="settings-btn" onClick={() => fileRef.current?.click()}>
            📥 백업 가져오기
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void doImport(f)
              e.target.value = ''
            }}
          />
          <button className="settings-btn danger" onClick={doReset}>
            🗑️ 모든 데이터 삭제
          </button>
        </div>
      </section>

      <section className="card">
        <h2 className="card-title">밥팅구리의 그날 정보</h2>
        <p className="small muted" style={{ lineHeight: 1.7, margin: 0 }}>
          🔒 모든 기록은 <b>이 기기에만</b> 저장돼요. 서버로 전송되지 않고, 계정도 필요 없어요.
          기기를 바꿀 땐 백업 내보내기/가져오기를 이용하세요.
          <br />
          <br />
          ⚕️ 이 앱의 예측과 팁은 참고용 정보이며 의료적 조언, 진단, 피임 수단이 아니에요.
          <br />
          <br />
          버전 0.1.0
        </p>
      </section>
    </main>
  )
}
