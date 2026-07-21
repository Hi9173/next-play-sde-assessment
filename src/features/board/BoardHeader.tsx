import {
  ArrowsDownUp,
  CheckCircle,
  MagnifyingGlass,
  Plus,
  Target,
  WarningDiamond,
  WarningOctagon,
  X,
} from '@phosphor-icons/react'
import { useEffect, useRef, type ReactNode } from 'react'

import type { Label } from '../labels/types'
import type {
  BoardStats,
  TaskPriorityFilter,
  TaskRanking,
} from './types'

interface BoardHeaderProps {
  stats: BoardStats
  onCreate?: () => void
  isBusy?: boolean
  overdueCount: number
  ranking: TaskRanking
  onRankingChange: (ranking: TaskRanking) => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  priorityFilter: TaskPriorityFilter
  onPriorityFilterChange: (priority: TaskPriorityFilter) => void
  labels: Label[]
  selectedLabelIds: ReadonlySet<string>
  onLabelFilterToggle: (labelId: string) => void
  visibleCount: number
  totalCount: number
  onClearFilters: () => void
  onManageLabels?: () => void
}

interface StatProps {
  icon: ReactNode
  label: string
  value: string | number
  tone?: 'neutral' | 'info' | 'warning' | 'success' | 'accent' | 'danger'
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
  overdueCount,
  ranking,
  onRankingChange,
  searchQuery,
  onSearchQueryChange,
  priorityFilter,
  onPriorityFilterChange,
  labels,
  selectedLabelIds,
  onLabelFilterToggle,
  visibleCount,
  totalCount,
  onClearFilters,
  onManageLabels,
}: BoardHeaderProps) {
  const searchInputRef = useRef<HTMLInputElement>(null)
  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    priorityFilter !== 'all' ||
    selectedLabelIds.size > 0

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  return (
    <section className="project-header" aria-labelledby="project-title">
      <div className="project-header__identity">
        <h1 id="project-title">Production Board</h1>
        <p>A shared view of what’s next, in progress, and ready to ship.</p>
      </div>

      <div className="project-header__actions" aria-label="Board actions">
        <div className="search-control">
          <MagnifyingGlass size={18} weight="bold" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks"
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.target.value)}
          />
          {searchQuery ? (
            <button
              className="search-control__clear"
              type="button"
              aria-label="Clear search"
              onClick={() => onSearchQueryChange('')}
            >
              <X size={15} weight="bold" aria-hidden="true" />
            </button>
          ) : (
            <kbd>⌘ K</kbd>
          )}
        </div>
        <label className="rank-control">
          <ArrowsDownUp size={17} weight="bold" aria-hidden="true" />
          <span className="rank-control__label">Rank by</span>
          <select
            aria-label="Rank tasks by"
            value={ranking}
            disabled={isBusy}
            onChange={(event) =>
              onRankingChange(event.target.value as TaskRanking)
            }
          >
            <option value="manual">Manual</option>
            <option value="due_date">Due date</option>
            <option value="priority">Priority</option>
          </select>
        </label>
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

      <div className="filter-toolbar" aria-label="Task filters">
        <div
          className="filter-group priority-filter"
          role="group"
          aria-label="Filter tasks by priority"
        >
          <span className="filter-toolbar__label">Priority</span>
          <div className="filter-group__options">
            {(['all', 'high', 'normal', 'low'] as const).map((priority) => (
              <button
                key={priority}
                className={`priority-filter__option priority-filter__option--${priority}`}
                type="button"
                aria-pressed={priorityFilter === priority}
                onClick={() => onPriorityFilterChange(priority)}
              >
                {priority === 'all'
                  ? 'All'
                  : `${priority[0].toUpperCase()}${priority.slice(1)}`}
              </button>
            ))}
          </div>
        </div>

        <div
          className="filter-group label-filter"
          role="group"
          aria-label="Filter tasks by label"
        >
          <button
            className="filter-toolbar__label label-filter__manage"
            type="button"
            aria-label="Manage labels"
            title="Create, rename, recolor, or delete labels"
            disabled={!onManageLabels || isBusy}
            onClick={onManageLabels}
          >
            <span>Labels</span>
            <span className="label-filter__manage-cue" aria-hidden="true">
              Manage
            </span>
          </button>
          <div className="filter-group__options label-filter__options">
            {labels.length > 0 ? (
              labels.map((label) => (
                <button
                  key={label.id}
                  className={`label-filter__option label-filter__option--${label.color}`}
                  type="button"
                  aria-pressed={selectedLabelIds.has(label.id)}
                  title={`Filter by ${label.name}`}
                  onClick={() => onLabelFilterToggle(label.id)}
                >
                  {label.name}
                </button>
              ))
            ) : (
              <button
                className="label-filter__empty"
                type="button"
                disabled={!onManageLabels || isBusy}
                onClick={onManageLabels}
              >
                Create your first label
              </button>
            )}
          </div>
        </div>

        <div className="filter-toolbar__summary" aria-live="polite">
          <span>
            Showing <strong>{visibleCount}</strong> of {totalCount} tasks
          </span>
          <button
            type="button"
            disabled={!hasActiveFilters}
            onClick={onClearFilters}
          >
            Clear filters
          </button>
        </div>
      </div>

      <div className="stat-strip" aria-label="Board summary">
        <Stat
          icon={<Target size={19} weight="duotone" />}
          label="Total tickets"
          value={stats.total}
          tone="info"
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
          icon={<WarningOctagon size={19} weight="duotone" />}
          label="Overdue"
          value={overdueCount}
          tone="danger"
        />
      </div>
    </section>
  )
}
