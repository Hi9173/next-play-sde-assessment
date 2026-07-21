import type {
  BoardColumnDefinition,
  BoardStats,
  DueState,
  Task,
  TaskPlacement,
  TaskPriorityFilter,
  TaskRanking,
  TaskStatus,
  TasksByStatus,
} from './types'

export function filterTasks(
  tasks: Task[],
  query: string,
  priority: TaskPriorityFilter = 'all',
  selectedLabelIds: ReadonlySet<string> = new Set(),
): Task[] {
  const normalizedQuery = query.trim().toLowerCase()

  return tasks.filter((task) => {
    if (priority !== 'all' && task.priority !== priority) {
      return false
    }

    if (
      selectedLabelIds.size > 0 &&
      !(task.labelIds ?? []).some((labelId) => selectedLabelIds.has(labelId))
    ) {
      return false
    }

    if (!normalizedQuery) {
      return true
    }

    return [
      task.id,
      task.title,
      task.description,
      task.priority,
    ].some((value) => value.toLowerCase().includes(normalizedQuery))
  })
}

export const BOARD_COLUMNS: BoardColumnDefinition[] = [
  {
    id: 'todo',
    title: 'To Do',
    code: 'QUEUE',
    description: 'Ready for pickup',
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    code: 'ACTIVE',
    description: 'Currently in production',
  },
  {
    id: 'in_review',
    title: 'In Review',
    code: 'VERIFY',
    description: 'Awaiting final checks',
  },
  {
    id: 'done',
    title: 'Done',
    code: 'SHIPPED',
    description: 'Cleared for release',
  },
]

const priorityWeight = {
  low: 1,
  normal: 2,
  high: 3,
} as const

function compareTasks(left: Task, right: Task, ranking: TaskRanking): number {
  if (ranking === 'due_date') {
    if (!left.dueDate && right.dueDate) return 1
    if (left.dueDate && !right.dueDate) return -1

    const dueDateOrder = (left.dueDate ?? '').localeCompare(right.dueDate ?? '')
    return dueDateOrder || left.position - right.position
  }

  if (ranking === 'priority') {
    const priorityOrder =
      priorityWeight[right.priority] - priorityWeight[left.priority]
    return priorityOrder || left.position - right.position
  }

  return left.position - right.position
}

export function groupTasksByStatus(
  tasks: Task[],
  ranking: TaskRanking = 'manual',
): TasksByStatus {
  const grouped: TasksByStatus = {
    todo: [],
    in_progress: [],
    in_review: [],
    done: [],
  }

  for (const task of tasks) {
    grouped[task.status].push(task)
  }

  for (const column of BOARD_COLUMNS) {
    grouped[column.id].sort((left, right) =>
      compareTasks(left, right, ranking),
    )
  }

  return grouped
}

function normalizeLane(tasks: Task[], status: TaskStatus): Task[] {
  return tasks.map((task, position) => ({ ...task, status, position }))
}

export function moveTask(
  tasks: Task[],
  taskId: string,
  targetStatus: TaskStatus,
  targetIndex: number,
): Task[] {
  const activeTask = tasks.find((task) => task.id === taskId)
  if (!activeTask) {
    return tasks
  }

  const grouped = groupTasksByStatus(tasks)
  const sourceStatus = activeTask.status
  const sourceLane = grouped[sourceStatus].filter((task) => task.id !== taskId)
  const targetLane =
    sourceStatus === targetStatus
      ? sourceLane
      : grouped[targetStatus].filter((task) => task.id !== taskId)
  const insertionIndex = Math.max(0, Math.min(targetIndex, targetLane.length))
  const nextTargetLane = [...targetLane]
  nextTargetLane.splice(insertionIndex, 0, {
    ...activeTask,
    status: targetStatus,
  })

  const changedLanes = new Map<TaskStatus, Task[]>()
  changedLanes.set(targetStatus, normalizeLane(nextTargetLane, targetStatus))

  if (sourceStatus !== targetStatus) {
    changedLanes.set(sourceStatus, normalizeLane(sourceLane, sourceStatus))
  }

  const nextTasks = BOARD_COLUMNS.flatMap(
    ({ id }) => changedLanes.get(id) ?? grouped[id],
  )

  return changedPlacements(tasks, nextTasks).length === 0 ? tasks : nextTasks
}

export function changedPlacements(
  before: Task[],
  after: Task[],
): TaskPlacement[] {
  const previousById = new Map(before.map((task) => [task.id, task]))

  return after.flatMap((task) => {
    const previous = previousById.get(task.id)
    if (
      previous &&
      previous.status === task.status &&
      previous.position === task.position
    ) {
      return []
    }

    return [
      {
        id: task.id,
        status: task.status,
        position: task.position,
      },
    ]
  })
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function getDueState(task: Task, today: Date): DueState {
  if (task.status === 'done') {
    return 'complete'
  }

  if (!task.dueDate) {
    return 'none'
  }

  const dueDate = new Date(`${task.dueDate}T00:00:00`)
  const currentDate = startOfLocalDay(today)
  const dayDifference = Math.round(
    (dueDate.getTime() - currentDate.getTime()) / 86_400_000,
  )

  if (dayDifference < 0) {
    return 'overdue'
  }

  if (dayDifference <= 2) {
    return 'soon'
  }

  return 'scheduled'
}

export function deriveBoardStats(tasks: Task[], today: Date): BoardStats {
  const completed = tasks.filter((task) => task.status === 'done').length
  const atRisk = tasks.filter((task) => {
    const dueState = getDueState(task, today)
    return dueState === 'overdue' || dueState === 'soon'
  }).length

  return {
    total: tasks.length,
    completed,
    atRisk,
    completionPercent:
      tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100),
  }
}
