import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { App } from './App'

describe('App', () => {
  afterEach(() => {
    window.history.replaceState({}, '', '/')
  })

  it('presents the production board and all four workflow columns', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: /launch readiness/i }),
    ).toBeInTheDocument()

    const board = screen.getByLabelText(/launch readiness task board/i)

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
  })

  it('offers a branded loading preview for checkpoint review', () => {
    window.history.replaceState({}, '', '/?state=loading')

    render(<App />)

    expect(
      screen.getByRole('status', { name: /synchronizing production board/i }),
    ).toBeInTheDocument()

  })

  it('offers an empty-board preview for checkpoint review', () => {
    window.history.replaceState({}, '', '/?state=empty')

    render(<App />)

    expect(screen.getAllByText(/clear lane/i)).toHaveLength(4)

  })
})
