import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from './App'

describe('App', () => {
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
})
