import { formatMD, fromKey } from '../lib/dates'
import type { DateKey } from '../types'

export interface ChartCycle {
  start: DateKey
  len: number
}

const W = 340
const H = 190
const M = { top: 18, right: 10, bottom: 26, left: 30 }
const PW = W - M.left - M.right
const PH = H - M.top - M.bottom

/** 최근 완결 주기 길이 막대 차트 — 정상 범위(21~35일) 밴드 포함 */
export default function CycleChart({ cycles }: { cycles: ChartCycle[] }) {
  const data = cycles.slice(-12)
  const lens = data.map((c) => c.len)
  const y0 = Math.min(20, Math.min(...lens) - 2)
  const y1 = Math.max(36, Math.max(...lens) + 2)
  const y = (v: number) => M.top + PH * (1 - (v - y0) / (y1 - y0))

  const slot = PW / data.length
  const barW = Math.min(26, slot * 0.6)

  const ticks: number[] = []
  for (let t = Math.ceil(y0 / 5) * 5; t <= y1; t += 5) ticks.push(t)

  const minLen = Math.min(...lens)
  const maxLen = Math.max(...lens)
  // 선택적 직접 라벨: 최신 + 최소 + 최대만
  const labelIdx = new Set<number>([
    data.length - 1,
    lens.indexOf(minLen),
    lens.indexOf(maxLen),
  ])

  const xLabelEvery = Math.max(1, Math.ceil(data.length / 6))

  const bandTop = y(Math.min(y1, 35))
  const bandBot = y(Math.max(y0, 21))

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label="주기 길이 변화 차트">
      {/* 정상 범위 밴드 */}
      <rect x={M.left} y={bandTop} width={PW} height={bandBot - bandTop} fill="var(--track)" opacity="0.6" />
      <text x={M.left + PW - 4} y={bandTop + 11} fontSize="9.5" fill="var(--ink-3)" textAnchor="end">
        일반적 범위 21–35일
      </text>

      {/* 그리드 + y 라벨 */}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={M.left} x2={M.left + PW} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth="1" />
          <text x={M.left - 6} y={y(t) + 3.5} fontSize="10" fill="var(--ink-3)" textAnchor="end">
            {t}
          </text>
        </g>
      ))}

      {/* 막대 */}
      {data.map((c, i) => {
        const x = M.left + i * slot + (slot - barW) / 2
        const top = y(c.len)
        const h = M.top + PH - top
        const r = Math.min(4, barW / 2)
        const latest = i === data.length - 1
        const month = fromKey(c.start).getMonth() + 1
        return (
          <g key={c.start}>
            <path
              d={`M ${x} ${top + h} L ${x} ${top + r} Q ${x} ${top} ${x + r} ${top} L ${x + barW - r} ${top} Q ${x + barW} ${top} ${x + barW} ${top + r} L ${x + barW} ${top + h} Z`}
              fill={latest ? 'var(--pink-strong)' : 'var(--pink)'}
              opacity={latest ? 1 : 0.75}
            >
              <title>{`${formatMD(c.start)} 시작 주기 · ${c.len}일`}</title>
            </path>
            {labelIdx.has(i) && (
              <text
                x={x + barW / 2}
                y={top - 5}
                fontSize="10.5"
                fontWeight="700"
                fill={latest ? 'var(--ink)' : 'var(--ink-2)'}
                textAnchor="middle"
              >
                {c.len}
              </text>
            )}
            {(i % xLabelEvery === 0 || latest) && (
              <text
                x={x + barW / 2}
                y={M.top + PH + 15}
                fontSize="10"
                fill="var(--ink-3)"
                textAnchor="middle"
              >
                {month}월
              </text>
            )}
          </g>
        )
      })}

      {/* 기준선 */}
      <line
        x1={M.left}
        x2={M.left + PW}
        y1={M.top + PH}
        y2={M.top + PH}
        stroke="var(--ink-3)"
        strokeWidth="1"
        opacity="0.5"
      />
    </svg>
  )
}
