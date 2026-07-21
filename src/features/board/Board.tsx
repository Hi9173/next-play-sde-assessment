import { GameController, Pulse } from '@phosphor-icons/react'
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  type Announcements,
  type DragEndEvent,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useCallback, useState } from 'react'

import { LabelManagerDialog } from '../labels/LabelManagerDialog'
import type { LabelRepository } from '../labels/labelRepository'
import type { Label } from '../labels/types'
import { useLabels } from '../labels/useLabels'
import { TaskDialog } from '../tasks/TaskDialog'
import { TaskCardPreview } from '../tasks/TaskCard'
import type { TaskRepository } from '../tasks/taskRepository'
import { BoardColumn } from './BoardColumn'
import { BoardHeader } from './BoardHeader'
import { OperationNotice } from './OperationNotice'
import {
  BOARD_COLUMNS,
  deriveBoardStats,
  filterTasks,
  getDueState,
  groupTasksByStatus,
} from './boardModel'
import type {
  Task,
  TaskPriorityFilter,
  TaskRanking,
  TaskStatus,
} from './types'
import { useTaskBoard } from './useTaskBoard'

interface BoardProps {
  tasks: Task[]
  labels?: Label[]
  today?: Date
  connection?: 'preview' | 'cloud'
  guestId?: string
  taskRepository?: TaskRepository
  labelRepository?: LabelRepository
}

const disabledLabelRepository: LabelRepository = {
  list: async () => [],
  create: async () => {
    throw new Error('Label creation is unavailable in preview mode.')
  },
  update: async () => {
    throw new Error('Label editing is unavailable in preview mode.')
  },
  remove: async () => {
    throw new Error('Label deletion is unavailable in preview mode.')
  },
}

const disabledTaskRepository: TaskRepository = {
  list: async () => [],
  create: async () => {
    throw new Error('Task creation is unavailable in preview mode.')
  },
  update: async () => {
    throw new Error('Task editing is unavailable in preview mode.')
  },
  remove: async () => {
    throw new Error('Task deletion is unavailable in preview mode.')
  },
  persistPlacements: async () => {
    throw new Error('Task movement is unavailable in preview mode.')
  },
}

type DialogState =
  | { mode: 'create'; status: TaskStatus }
  | { mode: 'edit'; task: Task }
  | null

export function Board({
  tasks,
  labels: initialLabels = [],
  today = new Date(),
  connection = 'preview',
  guestId,
  taskRepository,
  labelRepository,
}: BoardProps) {
  const [dialog, setDialog] = useState<DialogState>(null)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const [ranking, setRanking] = useState<TaskRanking>('manual')
  const [searchQuery, setSearchQuery] = useState('')
  const [priorityFilter, setPriorityFilter] =
    useState<TaskPriorityFilter>('all')
  const [selectedLabelIds, setSelectedLabelIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [isLabelManagerOpen, setIsLabelManagerOpen] = useState(false)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const isCloudConnected = connection === 'cloud'
  const isInteractive = Boolean(isCloudConnected && guestId && taskRepository)
  const isLabelInteractive = Boolean(
    isCloudConnected && guestId && labelRepository,
  )
  const board = useTaskBoard(
    tasks,
    guestId ?? 'preview',
    taskRepository ?? disabledTaskRepository,
  )
  const { removeLabelFromTasks } = board
  const handleLabelDeleted = useCallback(
    (labelId: string) => {
      removeLabelFromTasks(labelId)
      setSelectedLabelIds((current) => {
        if (!current.has(labelId)) {
          return current
        }

        const next = new Set(current)
        next.delete(labelId)
        return next
      })
    },
    [removeLabelFromTasks],
  )
  const labelBoard = useLabels(
    initialLabels,
    guestId ?? 'preview',
    labelRepository ?? disabledLabelRepository,
    handleLabelDeleted,
  )
  const groupedTasks = groupTasksByStatus(board.tasks)
  const filteredTasks = filterTasks(
    board.tasks,
    searchQuery,
    priorityFilter,
    selectedLabelIds,
  )
  const visibleTasks = groupTasksByStatus(filteredTasks, ranking)
  const isManualRanking = ranking === 'manual'
  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    priorityFilter !== 'all' ||
    selectedLabelIds.size > 0
  const allowsLaneReorder = isManualRanking && !hasActiveFilters
  const activeTask = activeTaskId
    ? board.tasks.find((task) => task.id === activeTaskId)
    : undefined
  const stats = deriveBoardStats(board.tasks, today)
  const overdueCount = board.tasks.filter(
    (task) => getDueState(task, today) === 'overdue',
  ).length
  const labelUsageCounts = board.tasks.reduce<Record<string, number>>(
    (counts, task) => {
      for (const labelId of task.labelIds ?? []) {
        counts[labelId] = (counts[labelId] ?? 0) + 1
      }
      return counts
    },
    {},
  )
  const guestReference = guestId?.slice(0, 8).toUpperCase()
  const taskTitle = (taskId: string) =>
    board.tasks.find((task) => task.id === taskId)?.title ?? 'task'
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${taskTitle(String(active.id))}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${taskTitle(String(active.id))} is over ${
            (over.data.current?.status as TaskStatus | undefined) ?? 'the board'
          }.`
        : `${taskTitle(String(active.id))} is no longer over a drop target.`,
    onDragEnd: ({ active, over }) =>
      over
        ? `${taskTitle(String(active.id))} was dropped.`
        : `${taskTitle(String(active.id))} was returned to its previous position.`,
    onDragCancel: ({ active }) =>
      `Movement cancelled. ${taskTitle(String(active.id))} was returned.`,
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveTaskId(null)
    if (!over || !isInteractive || board.isMutating) {
      return
    }

    const activeId = String(active.id)
    if (activeId === String(over.id)) {
      return
    }

    const targetStatus = over.data.current?.status as TaskStatus | undefined
    if (!targetStatus) {
      return
    }

    const sourceStatus = board.tasks.find(
      (task) => task.id === activeId,
    )?.status
    if (!allowsLaneReorder && sourceStatus === targetStatus) {
      return
    }

    const targetLane = groupedTasks[targetStatus]
    const targetIndex = allowsLaneReorder
      ? over.data.current?.type === 'task'
        ? Math.max(
            0,
            targetLane.findIndex((task) => task.id === String(over.id)),
          )
        : targetLane.length
      : targetLane.length

    void board.moveTask(activeId, targetStatus, targetIndex)
  }

  function handleLabelFilterToggle(labelId: string) {
    setSelectedLabelIds((current) => {
      const next = new Set(current)

      if (next.has(labelId)) {
        next.delete(labelId)
      } else {
        next.add(labelId)
      }

      return next
    })
  }

  return (
    <div className={`app-shell${activeTaskId ? ' app-shell--dragging' : ''}`}>
      <header className="utility-bar">
        <a className="brand-lockup" href="#board" aria-label="Task Board home">
          <span className="brand-mark" aria-hidden="true">
            <GameController size={21} weight="fill" />
          </span>
          <span className="brand-name">NEXT PLAY</span>
          <span className="brand-divider">/</span>
          <span className="brand-product">TASK BOARD</span>
        </a>

        <div
          className="system-status"
          aria-label={
            isCloudConnected
              ? `Guest session ${guestReference ?? ''} connected to cloud sync`
              : 'Preview environment status'
          }
        >
          <Pulse size={16} weight="bold" aria-hidden="true" />
          <span>{isCloudConnected ? 'GUEST SESSION' : 'LOCAL PREVIEW'}</span>
          <span className="system-status__mode">
            {isCloudConnected ? 'CLOUD SYNC' : 'FIXTURE DATA'}
          </span>
        </div>
      </header>

      <main id="board" className="workspace">
        <BoardHeader
          stats={stats}
          onCreate={
            isInteractive
              ? () => setDialog({ mode: 'create', status: 'todo' })
              : undefined
          }
          isBusy={board.isMutating}
          overdueCount={overdueCount}
          ranking={ranking}
          onRankingChange={setRanking}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          priorityFilter={priorityFilter}
          onPriorityFilterChange={setPriorityFilter}
          labels={labelBoard.labels}
          selectedLabelIds={selectedLabelIds}
          onLabelFilterToggle={handleLabelFilterToggle}
          visibleCount={filteredTasks.length}
          totalCount={board.tasks.length}
          onClearFilters={() => {
            setSearchQuery('')
            setPriorityFilter('all')
            setSelectedLabelIds(new Set())
          }}
          onManageLabels={
            isLabelInteractive ? () => setIsLabelManagerOpen(true) : undefined
          }
        />

        {board.notice && (
          <OperationNotice
            notice={board.notice}
            onDismiss={board.dismissNotice}
          />
        )}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          accessibility={{
            announcements,
            screenReaderInstructions: {
              draggable:
                'Press Space or Enter to pick up a task. Use arrow keys to move it, then press Space or Enter to drop. Press Escape to cancel.',
            },
          }}
          onDragStart={({ active }) => setActiveTaskId(String(active.id))}
          onDragCancel={() => setActiveTaskId(null)}
          onDragEnd={handleDragEnd}
        >
          <div className="board-scroll" aria-label="Production Board">
            <div className="board-grid">
              {BOARD_COLUMNS.map((column, index) => (
                <BoardColumn
                  key={column.id}
                  column={column}
                  tasks={visibleTasks[column.id]}
                  today={today}
                  sequence={index}
                  onAdd={
                    isInteractive
                      ? () => setDialog({ mode: 'create', status: column.id })
                      : undefined
                  }
                  onEdit={
                    isInteractive
                      ? (task) => setDialog({ mode: 'edit', task })
                      : undefined
                  }
                  isBusy={board.isMutating}
                  canDrop={isInteractive && !board.isMutating}
                  canDrag={isInteractive && !board.isMutating}
                  labels={labelBoard.labels}
                />
              ))}
            </div>
          </div>

          <DragOverlay
            zIndex={60}
            dropAnimation={{
              duration: 180,
              easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
            }}
          >
            {activeTask ? (
              <TaskCardPreview
                task={activeTask}
                today={today}
                labels={labelBoard.labels.filter((label) =>
                  (activeTask.labelIds ?? []).includes(label.id),
                )}
              />
            ) : null}
          </DragOverlay>
        </DndContext>

        <footer className="workspace-footer">
          <span>
            {isCloudConnected
              ? 'PERSONAL GUEST WORKSPACE'
              : 'LOCAL PREVIEW'}
          </span>
          <span>
            {isInteractive
              ? allowsLaneReorder
                ? 'Drag: reorder / move across stages'
                : 'Drag: move across stages / view order stays fixed'
              : 'Interactive controls available on live board'}
          </span>
        </footer>
      </main>

      {dialog?.mode === 'create' && (
        <TaskDialog
          mode="create"
          initialStatus={dialog.status}
          labels={labelBoard.labels}
          onSubmit={board.createTask}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.mode === 'edit' && (
        <TaskDialog
          mode="edit"
          task={dialog.task}
          labels={labelBoard.labels}
          onSubmit={(draft) => board.updateTask(dialog.task.id, draft)}
          onDelete={() => board.deleteTask(dialog.task.id)}
          onClose={() => setDialog(null)}
        />
      )}

      {isLabelManagerOpen && (
        <LabelManagerDialog
          labels={labelBoard.labels}
          usageCounts={labelUsageCounts}
          isBusy={labelBoard.isMutating}
          onCreate={labelBoard.createLabel}
          onUpdate={labelBoard.updateLabel}
          onDelete={labelBoard.deleteLabel}
          onClose={() => setIsLabelManagerOpen(false)}
        />
      )}
    </div>
  )
}
