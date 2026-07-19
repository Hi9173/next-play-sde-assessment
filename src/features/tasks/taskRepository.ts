import type { SupabaseClient } from '@supabase/supabase-js'

import type { Database, TaskRow } from '../../lib/supabase/database.types'
import type { Task } from '../board/types'

export interface TaskRepository {
  list(userId: string): Promise<Task[]>
}

export class TaskRepositoryError extends Error {
  constructor(cause: unknown) {
    super('Unable to load the production board. Check your connection and try again.', {
      cause,
    })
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
        throw new TaskRepositoryError(error)
      }

      return (data ?? []).map(mapTaskRow)
    },
  }
}
