import {
  CalendarDots,
  CheckCircle,
  DotsSixVertical,
  Flag,
  Warning,
} from '@phosphor-icons/react'
import { useSortable } from '@dnd-kit/sortable'
import type { CSSProperties, ReactNode } from 'react'

import { getDueState } from '../board/boardModel'
import type { DueState, Task } from '../board/types'
import { LabelChip } from '../labels/LabelChip'
import type { Label } from '../labels/types'

interface TaskCardProps {
  task: Task
  today: Date
  onEdit?: () => void
  isBusy?: boolean
  canDrag?: boolean
  labels?: Label[]
}

const dueStateLabels: Record<DueState, string> = {
  none: 'No due date',
  overdue: 'Overdue',
  soon: 'Due soon',
  scheduled: 'Scheduled',
  complete: 'Completed',
}

function DueStateIcon({ state }: { state: DueState }) {
  if (state === 'complete') {
    return <CheckCircle size={15} weight="fill" aria-hidden="true" />
  }

  if (state === 'overdue') {
    return <Warning size={15} weight="fill" aria-hidden="true" />
  }

  return <CalendarDots size={15} weight="duotone" aria-hidden="true" />
}

function formatDueDate(dueDate: string | null): string | null {
  if (!dueDate) {
    return null
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${dueDate}T00:00:00`))
}

function labelAccentClass(labels: Label[]): string {
  return labels[0] ? ` task-card--label-${labels[0].color}` : ''
}

function TaskCardBody({
  task,
  today,
  dragHandle,
  labels,
}: {
  task: Task
  today: Date
  dragHandle: ReactNode
  labels: Label[]
}) {
  const dueState = getDueState(task, today)
  const formattedDueDate = formatDueDate(task.dueDate)

  return (
    <>
      {dragHandle}

      <div className="task-card__content">
        <h3>{task.title}</h3>
        <p>{task.description}</p>
      </div>

      {labels.length > 0 && (
        <div className="task-card__labels" aria-label="Task labels">
          {labels.slice(0, 3).map((label) => (
            <LabelChip key={label.id} label={label} compact />
          ))}
          {labels.length > 3 && (
            <span className="label-chip label-chip--overflow">
              +{labels.length - 3}
            </span>
          )}
        </div>
      )}

      <footer className="task-card__footer">
        <span className={`priority priority--${task.priority}`}>
          <Flag size={14} weight="fill" aria-hidden="true" />
          {task.priority}
        </span>

        {dueState !== 'none' && (
          <span className={`due-state due-state--${dueState}`}>
            <DueStateIcon state={dueState} />
            {dueStateLabels[dueState]}
            {formattedDueDate && dueState !== 'complete'
              ? ` / ${formattedDueDate}`
              : ''}
          </span>
        )}
      </footer>
    </>
  )
}

export function TaskCardPreview({
  task,
  today,
  labels = [],
}: {
  task: Task
  today: Date
  labels?: Label[]
}) {
  return (
    <article
      className={`task-card${labelAccentClass(labels)} task-card--overlay`}
      data-dnd-overlay="true"
      aria-hidden="true"
    >
      <TaskCardBody
        task={task}
        today={today}
        labels={labels}
        dragHandle={
          <span className="drag-handle drag-handle--preview" aria-hidden="true">
            <DotsSixVertical size={18} weight="bold" />
          </span>
        }
      />
    </article>
  )
}

export function TaskCard({
  task,
  today,
  onEdit,
  isBusy = false,
  canDrag = false,
  labels = [],
}: TaskCardProps) {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: task.id,
    data: { type: 'task', status: task.status, taskId: task.id },
    disabled: !canDrag || isBusy,
  })
  const style: CSSProperties = {
    transform: transform
      ? `translate3d(${transform.x}px, ${transform.y}px, 0) scaleX(${transform.scaleX}) scaleY(${transform.scaleY})`
      : undefined,
    transition,
  }

  return (
    <article
      ref={setNodeRef}
      className={`task-card${labelAccentClass(labels)}${isDragging ? ' task-card--dragging' : ''}`}
      style={style}
    >
      <button
        className="task-card__open"
        type="button"
        aria-label={`Edit ${task.title}`}
        disabled={!onEdit || isBusy}
        onClick={onEdit}
      />
      <TaskCardBody
        task={task}
        today={today}
        labels={labels}
        dragHandle={
          <button
            ref={setActivatorNodeRef}
            className="drag-handle"
            type="button"
            disabled={!canDrag || isBusy}
            {...attributes}
            {...listeners}
            aria-label={`Move ${task.title}`}
            title={
              canDrag
                ? 'Drag, or press Space then use arrow keys'
                : 'Available on the live board'
            }
          >
            <DotsSixVertical size={18} weight="bold" aria-hidden="true" />
          </button>
        }
      />
    </article>
  )
}
