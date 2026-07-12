import { useState } from 'react'
import { useApp } from '../App'
import { verifyPin } from '../lib/pin'
import PinPad from './PinPad'

export default function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { data, resetAll } = useApp()
  const [message, setMessage] = useState<string>()

  const tryUnlock = async (pin: string) => {
    if (!data.lock) {
      onUnlock()
      return
    }
    if (await verifyPin(pin, data.lock)) {
      onUnlock()
    } else {
      setMessage('PIN이 일치하지 않아요')
    }
  }

  const forgot = () => {
    if (
      window.confirm('PIN은 복구할 수 없어요. 모든 기록을 삭제하고 처음부터 시작할까요?') &&
      window.confirm('정말로요? 백업이 없다면 기록이 영구히 사라져요.')
    ) {
      resetAll()
      onUnlock()
    }
  }

  return (
    <main className="lock-screen">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />
      <h1>새달</h1>
      <PinPad title="PIN을 입력하세요" message={message} onComplete={tryUnlock} />
      <button className="skip-link" onClick={forgot}>
        PIN을 잊으셨나요?
      </button>
    </main>
  )
}
