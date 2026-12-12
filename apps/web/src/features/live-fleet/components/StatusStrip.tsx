import type { CSSProperties } from 'react'
import type { StatusCounts, LiveStatus } from '../types/fleet.js'

type StatusFilter = 'all' | LiveStatus

const ITEMS: Array<{ key: StatusFilter; label: string; color: string }> = [
  { key: 'all', label: 'ALL UNITS', color: '#aab6c5' },
  { key: 'move', label: 'MOVING', color: '#45c99a' },
  { key: 'idle', label: 'IDLE', color: '#e6b45e' },
  { key: 'stop', label: 'STOPPED', color: '#9aa7b7' },
  { key: 'sos', label: 'SOS', color: '#f06b78' },
  { key: 'offline', label: 'OFFLINE', color: '#748297' },
]

interface Props {
  counts: StatusCounts
  active: StatusFilter
  onFilter: (filter: StatusFilter) => void
}

export default function StatusStrip({ counts, active, onFilter }: Props) {
  return (
    <div className="gps-status-strip">
      <span className="gps-status-strip__label">FILTER BY STATUS</span>
      <div className="gps-status-strip__filters" role="group" aria-label="Filter fleet by device status">
        {ITEMS.map(item => {
          const selected = active === item.key
          return (
            <button
              key={item.key}
              type="button"
              className="gps-status-filter"
              data-active={selected}
              data-status={item.key}
              aria-pressed={selected}
              onClick={() => onFilter(item.key)}
              style={{ '--gps-filter-color': item.color } as CSSProperties}
            >
              <span className="gps-status-filter__dot" aria-hidden="true" />
              <strong>{counts[item.key]}</strong>
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>
      <span className="gps-status-strip__coverage">{counts.all} units <i /> {counts.officers} officers</span>
    </div>
  )
}
