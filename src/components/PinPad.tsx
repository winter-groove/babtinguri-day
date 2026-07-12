import { useState } from 'react'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'] as const

interface PinPadProps {
  title: string
  /** 오류·안내 문구 — 비우면 자리만 유지 */
  message?: string
  onComplete: (pin: string) => void
}

/** 4자리 PIN 입력 패드 — 4자리가 채워지면 onComplete 호출 후 초기화 */
export default function PinPad({ title, message, onComplete }: PinPadProps) {
  const [value, setValue] = useState('')

  const press = (key: string) => {
    if (key === '⌫') {
      setValue((v) => v.slice(0, -1))
      return
    }
    if (!key || value.length >= 4) return
    const next = value + key
    setValue(next)
    if (next.length === 4) {
      // 마지막 점이 칠해진 걸 보여준 뒤 전달
      setTimeout(() => {
        setValue('')
        onComplete(next)
      }, 120)
    }
  }

  return (
    <div className="pinpad">
      <span className="pinpad-title">{title}</span>
      <div className="pin-dots" aria-label={`4자리 중 ${value.length}자리 입력됨`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`pin-dot${i < value.length ? ' filled' : ''}`} />
        ))}
      </div>
      <span className="pin-msg">{message ?? ''}</span>
      <div className="pin-grid">
        {KEYS.map((k, i) => (
          <button
            key={i}
            className={`pin-key${k ? '' : ' ghost'}`}
            disabled={!k}
            onClick={() => press(k)}
            aria-label={k === '⌫' ? '지우기' : k}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  )
}
