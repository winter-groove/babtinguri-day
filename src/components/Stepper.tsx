interface StepperProps {
  value: number
  min: number
  max: number
  unit?: string
  onChange: (v: number) => void
  label: string
}

export default function Stepper({ value, min, max, unit = '일', onChange, label }: StepperProps) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="줄이기">
        −
      </button>
      <span className="val">
        {value}
        {unit}
      </span>
      <button onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="늘리기">
        +
      </button>
    </div>
  )
}
