import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { OperationNotice } from './OperationNotice'

afterEach(() => {
  vi.useRealTimers()
})

describe('OperationNotice', () => {
  it('dismisses a success notice after one second', () => {
    vi.useFakeTimers()
    const onDismiss = vi.fn()

    render(
      <OperationNotice
        notice={{ tone: 'success', message: 'Task position saved.' }}
        onDismiss={onDismiss}
      />,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Task position saved.')

    act(() => vi.advanceTimersByTime(999))
    expect(onDismiss).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(1))
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('keeps an error notice visible until it is dismissed manually', () => {
    vi.useFakeTimers()
    const onDismiss = vi.fn()

    render(
      <OperationNotice
        notice={{ tone: 'error', message: 'Move could not be saved.' }}
        onDismiss={onDismiss}
      />,
    )

    act(() => vi.advanceTimersByTime(1_000))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Move could not be saved.',
    )
    expect(onDismiss).not.toHaveBeenCalled()
  })
})
