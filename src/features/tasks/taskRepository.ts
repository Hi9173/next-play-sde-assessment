import type { SupabaseClient } from '@supabase/supabase-js'

import { getSupabaseClient } from '../../lib/supabase/client'
import type { Database, TaskRow } from '../../lib/supabase/database.types'
import type {
  Task,
  TaskDraft,
  TaskPlacement,
} from '../board/types'

export interface TaskRepository {
  list(userId: string): Promise<Task[]>
  create(userId: string, draft: TaskDraft, position: number): Promise<Task>
  update(userId: string, taskId: string, draft: TaskDraft): Promise<Task>
  remove(userId: string, taskId: string): Promise<void>
  persistPlacements(
    userId: string,
    placements: TaskPlacement[],
  ): Promise<void>
}

type TaskRepositoryOperation = 'load' | 'create' | 'update' | 'delete' | 'move'

const errorMessages: Record<TaskRepositoryOperation, string> = {
  load: 'Unable to load the production board. Check your connection and try again.',
  create: 'Unable to create the task. Check your connection and try again.',
  update: 'Unable to save task changes. Your board was restored.',
  delete: 'Unable to delete the task. Your board was restored.',
  move: 'Unable to save the task move. The task returned to its previous position.',
}

export class TaskRepositoryError extends Error {
  constructor(operation: TaskRepositoryOperation, cause: unknown) {
    super(errorMessages[operation], { cause })
    this.name = 'TaskRepositoryError'
  }
}

function mapTaskRow(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    discipline: row.discipline,
    position: row.position,
  }
}

function mapTaskDraft(draft: TaskDraft) {
  return {
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    status: draft.status,
    priority: draft.priority,
    due_date: draft.dueDate || null,
    discipline: draft.discipline,
  }
}

export function createTaskRepository(
  client: SupabaseClient<Database>,
): TaskRepository {
  return {
    async list(userId) {
      const { data, error } = await client
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .order('status', { ascending: true })
        .order('position', { ascending: true })
        .order('created_at', { ascending: true })

      if (error) {
        throw new TaskRepositoryError('load', error)
      }

      return (data ?? []).map(mapTaskRow)
    },

    async create(userId, draft, position) {
      const { data, error } = await client
        .from('tasks')
        .insert({
          ...mapTaskDraft(draft),
          position,
          user_id: userId,
        })
        .select('*')
        .single()

      if (error || !data) {
        throw new TaskRepositoryError('create', error)
      }

      return mapTaskRow(data)
    },

    async update(userId, taskId, draft) {
      const { data, error } = await client
        .from('tasks')
        .update(mapTaskDraft(draft))
        .eq('id', taskId)
        .eq('user_id', userId)
        .select('*')
        .single()

      if (error || !data) {
        throw new TaskRepositoryError('update', error)
      }

      return mapTaskRow(data)
    },

    async remove(userId, taskId) {
      const { data, error } = await client
        .from('tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', userId)
        .select('id')
        .single()

      if (error || !data) {
        throw new TaskRepositoryError('delete', error)
      }
    },

    async persistPlacements(userId, placements) {
      await Promise.all(
        placements.map(async ({ id, status, position }) => {
          const { data, error } = await client
            .from('tasks')
            .update({ status, position })
            .eq('id', id)
            .eq('user_id', userId)
            .select('id')
            .single()

          if (error || !data) {
            throw new TaskRepositoryError('move', error)
          }
        }),
      )
    },
  }
}

function liveRepository(): TaskRepository {
  return createTaskRepository(getSupabaseClient())
}

export const liveTaskRepository: TaskRepository = {
  list: (userId) => liveRepository().list(userId),
  create: (userId, draft, position) =>
    liveRepository().create(userId, draft, position),
  update: (userId, taskId, draft) =>
    liveRepository().update(userId, taskId, draft),
  remove: (userId, taskId) => liveRepository().remove(userId, taskId),
  persistPlacements: (userId, placements) =>
    liveRepository().persistPlacements(userId, placements),
}
