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
import { useState } from 'react'

import { TaskDialog } from '../tasks/TaskDialog'
import { TaskCardPreview } from '../tasks/TaskCard'
import type { TaskRepository } from '../tasks/taskRepository'
import { BoardColumn } from './BoardColumn'
import { BoardHeader } from './BoardHeader'
import { OperationNotice } from './OperationNotice'
import {
  BOARD_COLUMNS,
  deriveBoardStats,
  groupTasksByStatus,
} from './boardModel'
import type { Task, TaskStatus } from './types'
import { useTaskBoard } from './useTaskBoard'

interface BoardProps {
  tasks: Task[]
  today?: Date
  connection?: 'preview' | 'cloud'
  guestId?: string
  taskRepository?: TaskRepository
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
  today = new Date(),
  connection = 'preview',
  guestId,
  taskRepository,
}: BoardProps) {
  const [dialog, setDialog] = useState<DialogState>(null)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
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
  const board = useTaskBoard(
    tasks,
    guestId ?? 'preview',
    taskRepository ?? disabledTaskRepository,
  )
  const groupedTasks = groupTasksByStatus(board.tasks)
  const activeTask = activeTaskId
    ? board.tasks.find((task) => task.id === activeTaskId)
    : undefined
  const stats = deriveBoardStats(board.tasks, today)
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

    const targetLane = groupedTasks[targetStatus]
    const targetIndex =
      over.data.current?.type === 'task'
        ? Math.max(
            0,
            targetLane.findIndex((task) => task.id === String(over.id)),
          )
        : targetLane.length

    void board.moveTask(activeId, targetStatus, targetIndex)
  }

  return (
    <div className={`app-shell${activeTaskId ? ' app-shell--dragging' : ''}`}>
      <header className="utility-bar">
        <a className="brand-lockup" href="#board" aria-label="Stageboard home">
          <span className="brand-mark" aria-hidden="true">
            <GameController size={21} weight="fill" />
          </span>
          <span className="brand-name">NEXT PLAY</span>
          <span className="brand-divider">/</span>
          <span className="brand-product">STAGEBOARD</span>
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
          <div className="board-scroll" aria-label="Launch Readiness task board">
            <div className="board-grid">
              {BOARD_COLUMNS.map((column, index) => (
                <BoardColumn
                  key={column.id}
                  column={column}
                  tasks={groupedTasks[column.id]}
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
              <TaskCardPreview task={activeTask} today={today} />
            ) : null}
          </DragOverlay>
        </DndContext>

        <footer className="workspace-footer">
          <span>
            {isCloudConnected
              ? `SECURE GUEST / ${guestReference ?? 'ACTIVE'}`
              : 'BUILD VIEW / RC-04'}
          </span>
          <span>
            {isInteractive
              ? 'Drag: pointer / touch / keyboard'
              : 'Interactive controls available on live board'}
          </span>
        </footer>
      </main>

      {dialog?.mode === 'create' && (
        <TaskDialog
          mode="create"
          initialStatus={dialog.status}
          onSubmit={board.createTask}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.mode === 'edit' && (
        <TaskDialog
          mode="edit"
          task={dialog.task}
          onSubmit={(draft) => board.updateTask(dialog.task.id, draft)}
          onDelete={() => board.deleteTask(dialog.task.id)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  )
}
