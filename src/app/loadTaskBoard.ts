import { ensureAnonymousSession } from '../features/auth/ensureAnonymousSession'
import type { Task } from '../features/board/types'
import { createLabelRepository } from '../features/labels/labelRepository'
import type { Label } from '../features/labels/types'
import { createTaskRepository } from '../features/tasks/taskRepository'
import { getSupabaseClient } from '../lib/supabase/client'

export interface TaskBoardLoadResult {
  userId: string
  tasks: Task[]
  labels: Label[]
}

export interface TaskBoardLoadDependencies {
  ensureSession(): Promise<{ userId: string }>
  listTasks(userId: string): Promise<Task[]>
  listLabels(userId: string): Promise<Label[]>
}

export async function loadTaskBoard(
  dependencies: TaskBoardLoadDependencies,
): Promise<TaskBoardLoadResult> {
  const { userId } = await dependencies.ensureSession()
  const [tasks, labels] = await Promise.all([
    dependencies.listTasks(userId),
    dependencies.listLabels(userId),
  ])

  return { userId, tasks, labels }
}

export function createSharedTaskBoardLoader(
  load: () => Promise<TaskBoardLoadResult>,
): () => Promise<TaskBoardLoadResult> {
  let activeRequest: Promise<TaskBoardLoadResult> | undefined

  return function sharedLoad() {
    activeRequest ??= load().catch((error: unknown) => {
      activeRequest = undefined
      throw error
    })

    return activeRequest
  }
}

async function loadFromSupabase(): Promise<TaskBoardLoadResult> {
  const client = getSupabaseClient()

  return loadTaskBoard({
    ensureSession: () => ensureAnonymousSession(client),
    listTasks: (userId) => createTaskRepository(client).list(userId),
    listLabels: (userId) => createLabelRepository(client).list(userId),
  })
}

export const loadLiveTaskBoard = createSharedTaskBoardLoader(loadFromSupabase)
