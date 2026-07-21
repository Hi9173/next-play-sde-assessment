export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done'

export type TaskPriority = 'low' | 'normal' | 'high'

export type TaskPriorityFilter = 'all' | TaskPriority

export type TaskRanking = 'manual' | 'due_date' | 'priority'

export interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  position: number
  labelIds?: string[]
}

export type TaskDraft = Omit<Task, 'id' | 'position'>

export interface TaskPlacement {
  id: string
  status: TaskStatus
  position: number
}

export type TaskDraftErrors = Partial<
  Record<'title' | 'description' | 'dueDate', string>
>

export interface BoardColumnDefinition {
  id: TaskStatus
  title: string
  code: string
  description: string
}

export type DueState =
  | 'none'
  | 'overdue'
  | 'soon'
  | 'scheduled'
  | 'complete'

export interface BoardStats {
  total: number
  completed: number
  atRisk: number
  completionPercent: number
}

export type TasksByStatus = Record<TaskStatus, Task[]>
