import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fixtureTasks } from '../features/board/fixtureTasks'
import { App } from './App'

describe('App', () => {
  afterEach(() => {
    window.history.replaceState({}, '', '/')
  })

  it('loads the guest production board and all four workflow columns', async () => {
    render(
      <App
        loadBoard={() =>
          Promise.resolve({ userId: 'guest-1', tasks: fixtureTasks })
        }
      />,
    )

    expect(
      screen.getByRole('status', { name: /synchronizing production board/i }),
    ).toBeInTheDocument()

    const board = await screen.findByLabelText(/launch readiness task board/i)

    expect(
      within(board).getByRole('region', { name: /^to do/i }),
    ).toBeInTheDocument()
    expect(
      within(board).getByRole('region', { name: /^in progress/i }),
    ).toBeInTheDocument()
    expect(
      within(board).getByRole('region', { name: /^in review/i }),
    ).toBeInTheDocument()
    expect(
      within(board).getByRole('region', { name: /^done/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/guest session/i)).toBeInTheDocument()
    expect(screen.getByText(/cloud sync/i)).toBeInTheDocument()
  })

  it('offers a branded loading preview for checkpoint review', () => {
    window.history.replaceState({}, '', '/?state=loading')
    const loadBoard = vi.fn()

    render(<App loadBoard={loadBoard} />)

    expect(
      screen.getByRole('status', { name: /synchronizing production board/i }),
    ).toBeInTheDocument()
    expect(loadBoard).not.toHaveBeenCalled()
  })

  it('offers an empty-board preview for checkpoint review', () => {
    window.history.replaceState({}, '', '/?state=empty')
    const loadBoard = vi.fn()

    render(<App loadBoard={loadBoard} />)

    expect(screen.getAllByText(/clear lane/i)).toHaveLength(4)
    expect(loadBoard).not.toHaveBeenCalled()
  })

  it('shows a recoverable startup error and retries the load', async () => {
    const user = userEvent.setup()
    const loadBoard = vi
      .fn()
      .mockRejectedValueOnce(new Error('network unavailable'))
      .mockResolvedValueOnce({ userId: 'guest-2', tasks: [] })

    render(<App loadBoard={loadBoard} />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/could not sync/i)
    expect(alert).toHaveTextContent(/network unavailable/i)

    await user.click(screen.getByRole('button', { name: /retry sync/i }))

    expect(await screen.findAllByText(/clear lane/i)).toHaveLength(4)
    expect(loadBoard).toHaveBeenCalledTimes(2)
  })
})
