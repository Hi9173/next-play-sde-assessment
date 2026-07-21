import { describe, expect, it, vi } from 'vitest'

import { fixtureTasks } from '../features/board/fixtureTasks'
import type { Label } from '../features/labels/types'
import { createSharedTaskBoardLoader, loadTaskBoard } from './loadTaskBoard'

describe('loadTaskBoard', () => {
  it('authenticates before loading tasks', async () => {
    const events: string[] = []
    const tasks = fixtureTasks.slice(0, 1)
    const labels: Label[] = [
      { id: 'label-1', name: 'Gameplay', color: 'cyan' },
    ]

    const result = await loadTaskBoard({
      ensureSession: async () => {
        events.push('session')
        return { userId: 'guest-1' }
      },
      listTasks: async (userId) => {
        events.push('tasks')
        expect(userId).toBe('guest-1')
        return tasks
      },
      listLabels: async (userId) => {
        events.push('labels')
        expect(userId).toBe('guest-1')
        return labels
      },
    })

    expect(events[0]).toBe('session')
    expect(events.slice(1).sort()).toEqual(['labels', 'tasks'])
    expect(result).toEqual({ userId: 'guest-1', tasks, labels })
  })
})

describe('createSharedTaskBoardLoader', () => {
  it('shares one in-flight request across concurrent callers', async () => {
    const load = vi
      .fn()
      .mockResolvedValue({ userId: 'guest-1', tasks: [], labels: [] })
    const sharedLoad = createSharedTaskBoardLoader(load)

    const firstRequest = sharedLoad()
    const secondRequest = sharedLoad()

    expect(firstRequest).toBe(secondRequest)
    await expect(firstRequest).resolves.toEqual({
      userId: 'guest-1',
      tasks: [],
      labels: [],
    })
    expect(load).toHaveBeenCalledOnce()
  })

  it('allows a retry after a failed request', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('network unavailable'))
      .mockResolvedValueOnce({ userId: 'guest-2', tasks: [], labels: [] })
    const sharedLoad = createSharedTaskBoardLoader(load)

    await expect(sharedLoad()).rejects.toThrow('network unavailable')
    await expect(sharedLoad()).resolves.toEqual({
      userId: 'guest-2',
      tasks: [],
      labels: [],
    })
    expect(load).toHaveBeenCalledTimes(2)
  })
})
