export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done'

export type TaskPriority = 'low' | 'normal' | 'high'

export type TaskDiscipline = 'Art' | 'Audio' | 'Design' | 'Engineering' | 'QA'

export interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  discipline: TaskDiscipline
  position: number
}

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
