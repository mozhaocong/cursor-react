import { memo, useMemo, useState } from 'react'

import type { WeatherCardPayload } from '@/shared/agentStream'
import style from './WeatherCard.module.less'

function toF(c: number) {
  return Math.round((c * 9) / 5 + 32)
}

function displayTemp(c: number, unit: 'celsius' | 'fahrenheit') {
  return unit === 'fahrenheit' ? toF(c) : c
}

function HourlyChart({
  hourly,
  unit,
}: {
  hourly: WeatherCardPayload['hourly']
  unit: 'celsius' | 'fahrenheit'
}) {
  const points = useMemo(() => {
    if (hourly.length < 2) return null
    const temps = hourly.map((h) => displayTemp(h.temp, unit))
    const min = Math.min(...temps) - 2
    const max = Math.max(...temps) + 2
    const range = max - min || 1
    const w = 560
    const h = 72
    const padX = 8
    const padY = 18
    const coords = temps.map((t, i) => {
      const x = padX + (i / (temps.length - 1)) * (w - padX * 2)
      const y = padY + (1 - (t - min) / range) * (h - padY * 2)
      return { x, y, t, label: hourly[i].label }
    })
    const line = coords.map((p) => `${p.x},${p.y}`).join(' ')
    return { w, h, coords, line, min, max }
  }, [hourly, unit])

  if (!points) return null

  const showLabels = points.coords.length <= 12
  const step = Math.max(1, Math.floor(points.coords.length / 8))

  return (
    <div className={style.chartWrap}>
      <svg
        className={style.chart}
        viewBox={`0 0 ${points.w} ${points.h}`}
        preserveAspectRatio="none"
        aria-hidden
      >
        <polyline
          className={style.chartLine}
          fill="none"
          points={points.line}
          strokeWidth="2"
        />
        {points.coords.map((p, i) => (
          <g key={i}>
            <circle className={style.chartDot} cx={p.x} cy={p.y} r="3" />
            {showLabels && i % step === 0 && (
              <text className={style.chartTemp} x={p.x} y={p.y - 8} textAnchor="middle">
                {p.t}°
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className={style.chartLabels}>
        {points.coords
          .filter((_, i) => i % step === 0)
          .map((p, i) => (
            <span key={i} className={style.chartLabel}>
              {p.label}
            </span>
          ))}
      </div>
    </div>
  )
}

export const WeatherCard = memo(function WeatherCard({ data }: { data: WeatherCardPayload }) {
  const [unit, setUnit] = useState<'celsius' | 'fahrenheit'>(data.unit)
  const location = [data.city, data.region, data.country].filter(Boolean).join(', ')
  const current = displayTemp(data.current.temp, unit)
  const unitSymbol = unit === 'fahrenheit' ? 'F' : 'C'
  const today = data.daily[0]?.date

  return (
    <div className={style.card}>
      <div className={style.header}>
        <div className={style.location}>{location}</div>
        <button
          type="button"
          className={style.unitToggle}
          onClick={() => setUnit((u) => (u === 'celsius' ? 'fahrenheit' : 'celsius'))}
          title="切换摄氏/华氏"
        >
          °{unitSymbol} / °{unit === 'celsius' ? 'F' : 'C'}
        </button>
      </div>

      <div className={style.current}>
        <span className={style.currentIcon} aria-hidden>
          {data.current.icon}
        </span>
        <div className={style.currentMain}>
          <span className={style.currentTemp}>{current}°</span>
          <span className={style.currentCond}>{data.current.condition}</span>
        </div>
      </div>

      <div className={style.dailyScroll}>
        {data.daily.map((day) => {
          const isToday = day.date === today
          return (
            <div
              key={day.date}
              className={`${style.dayCell} ${isToday ? style.dayToday : ''}`}
            >
              <span className={style.dayName}>{day.dayLabel}</span>
              <span className={style.dayIcon} aria-hidden>
                {day.icon}
              </span>
              <span className={style.dayHigh}>{displayTemp(day.high, unit)}°</span>
              <span className={style.dayLow}>{displayTemp(day.low, unit)}°</span>
            </div>
          )
        })}
      </div>

      {data.hourly.length > 1 && <HourlyChart hourly={data.hourly} unit={unit} />}

      <p className={style.source}>数据来源：Open-Meteo</p>
    </div>
  )
})
