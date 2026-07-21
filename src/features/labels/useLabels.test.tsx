import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { LabelRepository } from './labelRepository'
import type { Label } from './types'
import { useLabels } from './useLabels'

const labels: Label[] = [
  { id: 'label-z', name: 'VFX', color: 'violet' },
  { id: 'label-a', name: 'Audio', color: 'blue' },
]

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
  overrides: Partial<LabelRepository> = {},
): LabelRepository {
  return {
    list: vi.fn().mockResolvedValue(labels),
    create: vi.fn().mockResolvedValue({
      id: 'label-b',
      name: 'Blocked',
      color: 'red',
    }),
    update: vi.fn().mockImplementation(async (_userId, labelId, draft) => ({
      id: labelId,
      ...draft,
    })),
    remove: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  }
}

describe('useLabels', () => {
  it('keeps initial and newly created labels sorted by name', async () => {
    const labelRepository = repository()
    const { result } = renderHook(() =>
      useLabels(labels, 'guest-1', labelRepository, vi.fn()),
    )

    expect(result.current.labels.map(({ name }) => name)).toEqual([
      'Audio',
      'VFX',
    ])

    await act(async () => {
      await result.current.createLabel({ name: 'Blocked', color: 'red' })
    })

    expect(result.current.labels.map(({ name }) => name)).toEqual([
      'Audio',
      'Blocked',
      'VFX',
    ])
    expect(labelRepository.create).toHaveBeenCalledWith('guest-1', {
      name: 'Blocked',
      color: 'red',
    })
  })

  it('optimistically edits a label and restores the exact snapshot on failure', async () => {
    const update = deferred<Label>()
    const labelRepository = repository({
      update: vi.fn().mockReturnValue(update.promise),
    })
    const { result } = renderHook(() =>
      useLabels(labels, 'guest-1', labelRepository, vi.fn()),
    )

    let operation!: Promise<Label>
    act(() => {
      operation = result.current.updateLabel('label-z', {
        name: 'Animation',
        color: 'green',
      })
    })

    expect(result.current.isMutating).toBe(true)
    expect(result.current.labels.map(({ name }) => name)).toEqual([
      'Animation',
      'Audio',
    ])

    await act(async () => {
      update.reject(new Error('save failed'))
      await expect(operation).rejects.toThrow('save failed')
    })

    expect(result.current.labels).toEqual([
      { id: 'label-a', name: 'Audio', color: 'blue' },
      { id: 'label-z', name: 'VFX', color: 'violet' },
    ])
    expect(result.current.isMutating).toBe(false)
  })

  it('removes a label optimistically and notifies tasks only after persistence', async () => {
    const removal = deferred<void>()
    const onLabelDeleted = vi.fn()
    const labelRepository = repository({
      remove: vi.fn().mockReturnValue(removal.promise),
    })
    const { result } = renderHook(() =>
      useLabels(labels, 'guest-1', labelRepository, onLabelDeleted),
    )

    let operation!: Promise<void>
    act(() => {
      operation = result.current.deleteLabel('label-a')
    })

    expect(result.current.labels.map(({ id }) => id)).toEqual(['label-z'])
    expect(onLabelDeleted).not.toHaveBeenCalled()

    await act(async () => {
      removal.resolve()
      await operation
    })

    expect(onLabelDeleted).toHaveBeenCalledWith('label-a')
    expect(result.current.isMutating).toBe(false)
  })

  it('rejects overlapping label mutations', async () => {
    const update = deferred<Label>()
    const labelRepository = repository({
      update: vi.fn().mockReturnValue(update.promise),
    })
    const { result } = renderHook(() =>
      useLabels(labels, 'guest-1', labelRepository, vi.fn()),
    )

    let updateOperation!: Promise<Label>
    act(() => {
      updateOperation = result.current.updateLabel('label-z', {
        name: 'Animation',
        color: 'green',
      })
    })

    await act(async () => {
      await expect(
        result.current.createLabel({ name: 'Blocked', color: 'red' }),
      ).rejects.toThrow(/finish the current label update/i)
    })

    await act(async () => {
      update.resolve({ id: 'label-z', name: 'Animation', color: 'green' })
      await updateOperation
    })
  })
})
