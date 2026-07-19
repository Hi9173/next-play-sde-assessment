import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'

import type { Database, TaskRow } from '../../lib/supabase/database.types'
import { createTaskRepository } from './taskRepository'

const taskRow: TaskRow = {
  created_at: '2026-07-19T17:00:00.000Z',
  description: null,
  discipline: 'Engineering',
  due_date: '2026-07-24',
  id: '4c98db31-15af-4b44-a56c-f0cb5fe2fb46',
  position: 2,
  priority: 'high',
  status: 'in_progress',
  title: 'Profile hub-world traversal',
  updated_at: '2026-07-19T17:00:00.000Z',
  user_id: 'guest-1',
}

function createQueryClient(result: {
  data: TaskRow[] | null
  error: { message: string } | null
}) {
  const order = vi.fn()
  const eq = vi.fn()
  const orderChain = { eq, order }
  eq.mockReturnValue(orderChain)
  order
    .mockReturnValueOnce(orderChain)
    .mockReturnValueOnce(orderChain)
    .mockResolvedValueOnce(result)

  const select = vi.fn().mockReturnValue(orderChain)
  const from = vi.fn().mockReturnValue({ select })

  return {
    client: { from } as unknown as SupabaseClient<Database>,
    from,
    select,
    eq,
    order,
  }
}

describe('createTaskRepository', () => {
  it('loads rows in board order and maps database names', async () => {
    const query = createQueryClient({ data: [taskRow], error: null })

    await expect(
      createTaskRepository(query.client).list('guest-1'),
    ).resolves.toEqual([
      {
        id: taskRow.id,
        title: taskRow.title,
        description: '',
        status: taskRow.status,
        priority: taskRow.priority,
        dueDate: taskRow.due_date,
        discipline: taskRow.discipline,
        position: taskRow.position,
      },
    ])
    expect(query.from).toHaveBeenCalledWith('tasks')
    expect(query.select).toHaveBeenCalledWith('*')
    expect(query.eq).toHaveBeenCalledWith('user_id', 'guest-1')
    expect(query.order).toHaveBeenNthCalledWith(1, 'status', {
      ascending: true,
    })
    expect(query.order).toHaveBeenNthCalledWith(2, 'position', {
      ascending: true,
    })
    expect(query.order).toHaveBeenNthCalledWith(3, 'created_at', {
      ascending: true,
    })
  })

  it('surfaces a useful task-loading error', async () => {
    const query = createQueryClient({
      data: null,
      error: { message: 'network unavailable' },
    })

    await expect(
      createTaskRepository(query.client).list('guest-1'),
    ).rejects.toThrow(
      /unable to load the production board/i,
    )
  })
})
