import {
  CheckCircle,
  MagnifyingGlass,
  Plus,
  Target,
  WarningDiamond,
} from '@phosphor-icons/react'
import type { ReactNode } from 'react'

import type { BoardStats } from './types'

interface BoardHeaderProps {
  stats: BoardStats
  onCreate?: () => void
  isBusy?: boolean
}

interface StatProps {
  icon: ReactNode
  label: string
  value: string | number
  tone?: 'neutral' | 'warning' | 'success' | 'accent'
}

function Stat({ icon, label, value, tone = 'neutral' }: StatProps) {
  return (
    <div className={`stat stat--${tone}`}>
      <span className="stat__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="stat__copy">
        <span className="stat__value">{value}</span>
        <span className="stat__label">{label}</span>
      </span>
    </div>
  )
}

export function BoardHeader({
  stats,
  onCreate,
  isBusy = false,
}: BoardHeaderProps) {
  return (
    <section className="project-header" aria-labelledby="project-title">
      <div className="project-header__identity">
        <div className="eyebrow-row">
          <span className="eyebrow">NEON RIFT</span>
          <span className="eyebrow-separator" aria-hidden="true" />
          <span className="release-tag">RELEASE CANDIDATE 04</span>
        </div>
        <h1 id="project-title">Launch Readiness</h1>
        <p>
          Final production pass across combat, performance, audio, and release
          validation.
        </p>
      </div>

      <div className="project-header__actions" aria-label="Board actions">
        <button
          className="search-preview"
          type="button"
          disabled
          title="Search activates in checkpoint 4"
        >
          <MagnifyingGlass size={18} weight="bold" aria-hidden="true" />
          <span>Search tasks</span>
          <kbd>⌘ K</kbd>
        </button>
        <button
          className="primary-action"
          type="button"
          disabled={!onCreate || isBusy}
          title={
            onCreate ? 'Create a production task' : 'Available on the live board'
          }
          onClick={onCreate}
        >
          <Plus size={18} weight="bold" aria-hidden="true" />
          <span>New task</span>
        </button>
      </div>

      <div className="stat-strip" aria-label="Board summary">
        <Stat
          icon={<Target size={19} weight="duotone" />}
          label="Total tickets"
          value={stats.total}
        />
        <Stat
          icon={<WarningDiamond size={19} weight="duotone" />}
          label="At risk"
          value={stats.atRisk}
          tone="warning"
        />
        <Stat
          icon={<CheckCircle size={19} weight="duotone" />}
          label="Completed"
          value={stats.completed}
          tone="success"
        />
        <Stat
          icon={<span className="stat__percent-mark">%</span>}
          label="Release progress"
          value={`${stats.completionPercent}%`}
          tone="accent"
        />
      </div>
    </section>
  )
}
