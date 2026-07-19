import { describe, expect, it, vi } from 'vitest'

import { fixtureTasks } from '../features/board/fixtureTasks'
import { createSharedTaskBoardLoader, loadTaskBoard } from './loadTaskBoard'

describe('loadTaskBoard', () => {
  it('authenticates before loading tasks', async () => {
    const events: string[] = []
    const tasks = fixtureTasks.slice(0, 1)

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
    })

    expect(events).toEqual(['session', 'tasks'])
    expect(result).toEqual({ userId: 'guest-1', tasks })
  })
})

describe('createSharedTaskBoardLoader', () => {
  it('shares one in-flight request across concurrent callers', async () => {
    const load = vi.fn().mockResolvedValue({ userId: 'guest-1', tasks: [] })
    const sharedLoad = createSharedTaskBoardLoader(load)

    const firstRequest = sharedLoad()
    const secondRequest = sharedLoad()

    expect(firstRequest).toBe(secondRequest)
    await expect(firstRequest).resolves.toEqual({
      userId: 'guest-1',
      tasks: [],
    })
    expect(load).toHaveBeenCalledOnce()
  })

  it('allows a retry after a failed request', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('network unavailable'))
      .mockResolvedValueOnce({ userId: 'guest-2', tasks: [] })
    const sharedLoad = createSharedTaskBoardLoader(load)

    await expect(sharedLoad()).rejects.toThrow('network unavailable')
    await expect(sharedLoad()).resolves.toEqual({
      userId: 'guest-2',
      tasks: [],
    })
    expect(load).toHaveBeenCalledTimes(2)
  })
})
