import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'

import type { Database, TaskRow } from '../../lib/supabase/database.types'
import type { TaskDraft, TaskPlacement } from '../board/types'
import { createTaskRepository } from './taskRepository'

const taskRow: TaskRow = {
  created_at: '2026-07-19T17:00:00.000Z',
  description: null,
  due_date: '2026-07-24',
  id: '4c98db31-15af-4b44-a56c-f0cb5fe2fb46',
  position: 2,
  priority: 'high',
  status: 'in_progress',
  title: 'Profile hub-world traversal',
  updated_at: '2026-07-19T17:00:00.000Z',
  user_id: 'guest-1',
}

const taskDraft: TaskDraft = {
  title: '  Combat tutorial polish  ',
  description: '  Tighten the encounter prompts.  ',
  status: 'todo',
  priority: 'normal',
  dueDate: '2026-07-28',
  labelIds: [],
}

interface MutationQueryResult<T> {
  data: T | null
  error: { message: string } | null
}

function createMutationClient<T>(
  result: MutationQueryResult<T>,
  options: {
    previousLabelIds?: string[]
    taskLabelInsertErrors?: Array<{ message: string } | null>
  } = {},
) {
  const single = vi.fn().mockResolvedValue(result)
  const select = vi.fn().mockReturnValue({ single })
  const eq = vi.fn()
  const filterChain = { eq, select }
  eq.mockReturnValue(filterChain)
  const insert = vi.fn().mockReturnValue({ select })
  const update = vi.fn().mockReturnValue(filterChain)
  const remove = vi.fn().mockReturnValue(filterChain)
  const taskLabelsEq = vi.fn().mockResolvedValue({
    data: (options.previousLabelIds ?? []).map((label_id) => ({ label_id })),
    error: null,
  })
  const taskLabelsSelect = vi.fn().mockReturnValue({ eq: taskLabelsEq })
  const taskLabelsDeleteEq = vi.fn().mockResolvedValue({ error: null })
  const taskLabelsDelete = vi.fn().mockReturnValue({
    eq: taskLabelsDeleteEq,
  })
  const taskLabelsInsert = vi.fn()
  for (const error of options.taskLabelInsertErrors ?? []) {
    taskLabelsInsert.mockResolvedValueOnce({ error })
  }
  taskLabelsInsert.mockResolvedValue({ error: null })
  const from = vi.fn((table: string) =>
    table === 'task_labels'
      ? {
          select: taskLabelsSelect,
          insert: taskLabelsInsert,
          delete: taskLabelsDelete,
        }
      : { insert, update, delete: remove },
  )

  return {
    client: { from } as unknown as SupabaseClient<Database>,
    from,
    insert,
    update,
    remove,
    eq,
    select,
    single,
    taskLabelsDelete,
    taskLabelsInsert,
  }
}

function createQueryClient(result: {
  data: Array<TaskRow & { task_labels: Array<{ label_id: string }> }> | null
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
    const query = createQueryClient({
      data: [{ ...taskRow, task_labels: [{ label_id: 'label-a' }] }],
      error: null,
    })

    const tasks = await createTaskRepository(query.client).list('guest-1')

    expect(tasks).toEqual([
      {
        id: taskRow.id,
        title: taskRow.title,
        description: '',
        status: taskRow.status,
        priority: taskRow.priority,
        dueDate: taskRow.due_date,
        position: taskRow.position,
        labelIds: ['label-a'],
      },
    ])
    expect(tasks[0]).not.toHaveProperty('discipline')
    expect(query.from).toHaveBeenCalledWith('tasks')
    expect(query.select).toHaveBeenCalledWith('*, task_labels(label_id)')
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

  it('creates an owner-scoped task and maps the returned row', async () => {
    const query = createMutationClient({ data: taskRow, error: null })
    const draftWithLabels = {
      ...taskDraft,
      labelIds: ['label-a', 'label-b'],
    }

    await expect(
      createTaskRepository(query.client).create('guest-1', draftWithLabels, 2),
    ).resolves.toMatchObject({
      id: taskRow.id,
      title: taskRow.title,
      status: taskRow.status,
      position: taskRow.position,
      labelIds: ['label-a', 'label-b'],
    })

    expect(query.from).toHaveBeenCalledWith('tasks')
    expect(query.insert).toHaveBeenCalledWith({
      title: 'Combat tutorial polish',
      description: 'Tighten the encounter prompts.',
      status: 'todo',
      priority: 'normal',
      due_date: '2026-07-28',
      position: 2,
      user_id: 'guest-1',
    })
    expect(query.insert.mock.calls[0]?.[0]).not.toHaveProperty('discipline')
    expect(query.select).toHaveBeenCalledWith('*')
    expect(query.single).toHaveBeenCalledOnce()
    expect(query.taskLabelsInsert).toHaveBeenCalledWith([
      { task_id: taskRow.id, label_id: 'label-a' },
      { task_id: taskRow.id, label_id: 'label-b' },
    ])
  })

  it('removes a newly created task when its labels cannot be assigned', async () => {
    const query = createMutationClient(
      { data: taskRow, error: null },
      { taskLabelInsertErrors: [{ message: 'label insert failed' }] },
    )

    await expect(
      createTaskRepository(query.client).create(
        'guest-1',
        { ...taskDraft, labelIds: ['label-a'] },
        0,
      ),
    ).rejects.toThrow(/unable to create the task/i)

    expect(query.remove).toHaveBeenCalledOnce()
    expect(query.eq).toHaveBeenCalledWith('id', taskRow.id)
  })

  it('updates task fields without allowing ownership changes', async () => {
    const query = createMutationClient({ data: taskRow, error: null })

    await createTaskRepository(query.client).update(
      'guest-1',
      taskRow.id,
      taskDraft,
    )

    expect(query.update).toHaveBeenCalledWith({
      title: 'Combat tutorial polish',
      description: 'Tighten the encounter prompts.',
      status: 'todo',
      priority: 'normal',
      due_date: '2026-07-28',
    })
    expect(query.update.mock.calls[0]?.[0]).not.toHaveProperty('discipline')
    expect(query.eq).toHaveBeenNthCalledWith(1, 'id', taskRow.id)
    expect(query.eq).toHaveBeenNthCalledWith(2, 'user_id', 'guest-1')
    expect(query.select).toHaveBeenCalledWith('*')
  })

  it('restores previous labels when replacement labels cannot be saved', async () => {
    const query = createMutationClient(
      { data: taskRow, error: null },
      {
        previousLabelIds: ['old-label'],
        taskLabelInsertErrors: [{ message: 'label insert failed' }, null],
      },
    )
    const draft = { ...taskDraft, labelIds: ['new-label'] }

    await expect(
      createTaskRepository(query.client).update('guest-1', taskRow.id, draft),
    ).rejects.toThrow(/unable to save task changes/i)

    expect(query.update).not.toHaveBeenCalled()
    expect(query.taskLabelsDelete).toHaveBeenCalledTimes(2)
    expect(query.taskLabelsInsert).toHaveBeenNthCalledWith(1, [
      { task_id: taskRow.id, label_id: 'new-label' },
    ])
    expect(query.taskLabelsInsert).toHaveBeenNthCalledWith(2, [
      { task_id: taskRow.id, label_id: 'old-label' },
    ])
  })

  it('restores previous labels when the task row update fails', async () => {
    const query = createMutationClient(
      { data: null, error: { message: 'task update failed' } },
      { previousLabelIds: ['old-label'] },
    )

    await expect(
      createTaskRepository(query.client).update('guest-1', taskRow.id, {
        ...taskDraft,
        labelIds: ['new-label'],
      }),
    ).rejects.toThrow(/unable to save task changes/i)

    expect(query.taskLabelsDelete).toHaveBeenCalledTimes(2)
    expect(query.taskLabelsInsert).toHaveBeenNthCalledWith(1, [
      { task_id: taskRow.id, label_id: 'new-label' },
    ])
    expect(query.taskLabelsInsert).toHaveBeenNthCalledWith(2, [
      { task_id: taskRow.id, label_id: 'old-label' },
    ])
  })

  it('deletes only the active guest task', async () => {
    const query = createMutationClient({
      data: { id: taskRow.id },
      error: null,
    })

    await expect(
      createTaskRepository(query.client).remove('guest-1', taskRow.id),
    ).resolves.toBeUndefined()

    expect(query.remove).toHaveBeenCalledOnce()
    expect(query.eq).toHaveBeenNthCalledWith(1, 'id', taskRow.id)
    expect(query.eq).toHaveBeenNthCalledWith(2, 'user_id', 'guest-1')
    expect(query.select).toHaveBeenCalledWith('id')
  })

  it('persists only status and position for changed placements', async () => {
    const query = createMutationClient({
      data: { id: taskRow.id },
      error: null,
    })
    const placements: TaskPlacement[] = [
      { id: taskRow.id, status: 'done', position: 0 },
    ]

    await createTaskRepository(query.client).persistPlacements(
      'guest-1',
      placements,
    )

    expect(query.update).toHaveBeenCalledWith({ status: 'done', position: 0 })
    expect(query.eq).toHaveBeenNthCalledWith(1, 'id', taskRow.id)
    expect(query.eq).toHaveBeenNthCalledWith(2, 'user_id', 'guest-1')
  })

  it.each([
    ['create', 'create', /unable to create the task/i],
    ['update', 'update', /unable to save task changes/i],
    ['remove', 'delete', /unable to delete the task/i],
    ['persistPlacements', 'move', /unable to save the task move/i],
  ] as const)(
    'surfaces an operation-specific %s failure',
    async (method, _operation, message) => {
      const query = createMutationClient({
        data: null,
        error: { message: 'network unavailable' },
      })
      const repository = createTaskRepository(query.client)
      const operation =
        method === 'create'
          ? repository.create('guest-1', taskDraft, 0)
          : method === 'update'
            ? repository.update('guest-1', taskRow.id, taskDraft)
            : method === 'remove'
              ? repository.remove('guest-1', taskRow.id)
              : repository.persistPlacements('guest-1', [
                  { id: taskRow.id, status: 'done', position: 0 },
                ])

      await expect(operation).rejects.toThrow(message)
    },
  )
})
