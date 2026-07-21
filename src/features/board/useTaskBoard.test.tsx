import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { TaskRepository } from '../tasks/taskRepository'
import type { Task, TaskDraft } from './types'
import { useTaskBoard } from './useTaskBoard'

const initialTasks: Task[] = [
  {
    id: 'task-a',
    title: 'Tune boss phase transition',
    description: 'Smooth the state handoff.',
    status: 'todo',
    priority: 'high',
    dueDate: '2026-07-22',
    labelIds: [],
    position: 0,
  },
  {
    id: 'task-b',
    title: 'Review VFX readability',
    description: 'Check the launch build.',
    status: 'in_review',
    priority: 'normal',
    dueDate: null,
    labelIds: [],
    position: 0,
  },
]

const draft: TaskDraft = {
  title: 'Combat tutorial polish',
  description: 'Tighten the encounter prompts.',
  status: 'todo',
  priority: 'normal',
  dueDate: null,
  labelIds: [],
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

function repository(
  overrides: Partial<TaskRepository> = {},
): TaskRepository {
  return {
    list: vi.fn().mockResolvedValue(initialTasks),
    create: vi.fn().mockResolvedValue({
      ...draft,
      id: 'stored-task',
      position: 1,
    }),
    update: vi.fn().mockImplementation(async (_userId, taskId, nextDraft) => ({
      ...nextDraft,
      id: taskId,
      position: 0,
    })),
    remove: vi.fn().mockResolvedValue(undefined),
    persistPlacements: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  }
}

describe('useTaskBoard', () => {
  it('shows an optimistic card and replaces it with the stored row', async () => {
    const creation = deferred<Task>()
    const taskRepository = repository({
      create: vi.fn().mockReturnValue(creation.promise),
    })
    const { result } = renderHook(() =>
      useTaskBoard(initialTasks, 'guest-1', taskRepository),
    )

    let operation!: Promise<Task>
    act(() => {
      operation = result.current.createTask(draft)
    })

    expect(result.current.isMutating).toBe(true)
    expect(
      result.current.tasks.some(({ id }) => id.startsWith('optimistic-')),
    ).toBe(true)

    const storedTask: Task = {
      ...draft,
      id: 'stored-task',
      position: 1,
    }
    await act(async () => {
      creation.resolve(storedTask)
      await operation
    })

    expect(result.current.tasks).toContainEqual(storedTask)
    expect(
      result.current.tasks.some(({ id }) => id.startsWith('optimistic-')),
    ).toBe(false)
    expect(result.current.notice).toMatchObject({
      tone: 'success',
      message: 'Task created.',
    })
  })

  it('restores the prior task when an edit fails', async () => {
    const update = deferred<Task>()
    const taskRepository = repository({
      update: vi.fn().mockReturnValue(update.promise),
    })
    const { result } = renderHook(() =>
      useTaskBoard(initialTasks, 'guest-1', taskRepository),
    )
    const changedDraft: TaskDraft = {
      ...draft,
      title: 'Changed locally',
    }

    let operation!: Promise<Task>
    act(() => {
      operation = result.current.updateTask('task-a', changedDraft)
    })
    expect(result.current.tasks[0].title).toBe('Changed locally')

    await act(async () => {
      update.reject(new Error('Unable to save task changes.'))
      await expect(operation).rejects.toThrow(/unable to save/i)
    })

    expect(result.current.tasks).toEqual(initialTasks)
    expect(result.current.isMutating).toBe(false)
  })

  it('restores a deleted task when persistence fails', async () => {
    const removal = deferred<void>()
    const taskRepository = repository({
      remove: vi.fn().mockReturnValue(removal.promise),
    })
    const { result } = renderHook(() =>
      useTaskBoard(initialTasks, 'guest-1', taskRepository),
    )

    let operation!: Promise<void>
    act(() => {
      operation = result.current.deleteTask('task-a')
    })
    expect(result.current.tasks.map(({ id }) => id)).toEqual(['task-b'])

    await act(async () => {
      removal.reject(new Error('Unable to delete the task.'))
      await expect(operation).rejects.toThrow(/unable to delete/i)
    })

    expect(result.current.tasks).toEqual(initialTasks)
  })

  it('restores the exact board and reports a failed move', async () => {
    const placement = deferred<void>()
    const persistPlacements = vi.fn().mockReturnValue(placement.promise)
    const taskRepository = repository({ persistPlacements })
    const { result } = renderHook(() =>
      useTaskBoard(initialTasks, 'guest-1', taskRepository),
    )

    let operation!: Promise<boolean>
    act(() => {
      operation = result.current.moveTask('task-a', 'done', 0)
    })
    expect(result.current.tasks.find(({ id }) => id === 'task-a')).toMatchObject({
      status: 'done',
      position: 0,
    })

    await act(async () => {
      placement.reject(new Error('Move could not be saved.'))
      await operation
    })

    expect(result.current.tasks).toEqual(initialTasks)
    expect(result.current.notice).toEqual({
      tone: 'error',
      message: 'Move could not be saved.',
    })
    expect(persistPlacements).toHaveBeenCalledWith(
      'guest-1',
      expect.arrayContaining([
        { id: 'task-a', status: 'done', position: 0 },
      ]),
    )
  })

  it('does not write when a move leaves placement unchanged', async () => {
    const taskRepository = repository()
    const { result } = renderHook(() =>
      useTaskBoard(initialTasks, 'guest-1', taskRepository),
    )

    await act(async () => {
      await result.current.moveTask('task-a', 'todo', 0)
    })

    expect(taskRepository.persistPlacements).not.toHaveBeenCalled()
    expect(result.current.tasks).toEqual(initialTasks)
  })

  it('removes a deleted label from every local task without writing tasks', () => {
    const taskRepository = repository()
    const tasksWithLabels: Task[] = [
      { ...initialTasks[0], labelIds: ['label-delete', 'label-keep'] },
      { ...initialTasks[1], labelIds: ['label-delete'] },
    ]
    const { result } = renderHook(() =>
      useTaskBoard(tasksWithLabels, 'guest-1', taskRepository),
    )

    act(() => {
      result.current.removeLabelFromTasks('label-delete')
    })

    expect(result.current.tasks).toEqual([
      { ...tasksWithLabels[0], labelIds: ['label-keep'] },
      { ...tasksWithLabels[1], labelIds: [] },
    ])
    expect(taskRepository.update).not.toHaveBeenCalled()
    expect(taskRepository.persistPlacements).not.toHaveBeenCalled()
  })
})
