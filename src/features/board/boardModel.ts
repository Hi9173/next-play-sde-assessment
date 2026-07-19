import type {
  BoardColumnDefinition,
  BoardStats,
  DueState,
  Task,
  TasksByStatus,
} from './types'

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

export function groupTasksByStatus(tasks: Task[]): TasksByStatus {
  const grouped: TasksByStatus = {
    todo: [],
    in_progress: [],
    in_review: [],
    done: [],
  }

  for (const task of tasks) {
    grouped[task.status].push(task)
  }

  return grouped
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
