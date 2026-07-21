import { CaretRight, Plus } from '@phosphor-icons/react'
import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import type { CSSProperties } from 'react'

import { TaskCard } from '../tasks/TaskCard'
import type { Label } from '../labels/types'
import type { BoardColumnDefinition, Task } from './types'

interface BoardColumnProps {
  column: BoardColumnDefinition
  tasks: Task[]
  today: Date
  sequence: number
  onAdd?: () => void
  onEdit?: (task: Task) => void
  isBusy?: boolean
  canDrop?: boolean
  canDrag?: boolean
  labels?: Label[]
}

export function BoardColumn({
  column,
  tasks,
  today,
  sequence,
  onAdd,
  onEdit,
  isBusy = false,
  canDrop = false,
  canDrag = false,
  labels = [],
}: BoardColumnProps) {
  const headingId = `column-${column.id}`
  const { isOver, setNodeRef } = useDroppable({
    id: `lane-${column.id}`,
    data: { type: 'column', status: column.id },
    disabled: !canDrop,
  })

  return (
    <section
      className={`board-column board-column--${column.id}`}
      aria-labelledby={headingId}
      style={{ '--sequence': sequence } as CSSProperties}
    >
      <header className="column-header">
        <div className="column-header__title-row">
          <span className="column-signal" aria-hidden="true" />
          <div>
            <span className="column-code">{column.code}</span>
            <h2 id={headingId}>{column.title}</h2>
          </div>
          <span className="column-count" aria-label={`${tasks.length} tasks`}>
            {String(tasks.length).padStart(2, '0')}
          </span>
        </div>
        <p>{column.description}</p>
      </header>

      <div
        ref={setNodeRef}
        className={`column-tasks${isOver ? ' column-tasks--over' : ''}`}
        data-drop-target={canDrop ? 'true' : undefined}
      >
        <SortableContext
          items={tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.length > 0 ? (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                today={today}
                onEdit={onEdit ? () => onEdit(task) : undefined}
                isBusy={isBusy}
                canDrag={canDrag}
                labels={labels.filter((label) =>
                  (task.labelIds ?? []).includes(label.id),
                )}
              />
            ))
          ) : (
            <div className="empty-lane">
              <span className="empty-lane__icon" aria-hidden="true">
                <CaretRight size={19} weight="bold" />
              </span>
              <div>
                <strong>Clear Lane</strong>
                <span>No tasks in this stage</span>
              </div>
            </div>
          )}
        </SortableContext>
      </div>

      <button
        className="column-add"
        type="button"
        disabled={!onAdd || isBusy}
        title={onAdd ? `Add a task to ${column.title}` : 'Available on the live board'}
        onClick={onAdd}
      >
        <Plus size={16} weight="bold" aria-hidden="true" />
        Add task
      </button>
    </section>
  )
}
