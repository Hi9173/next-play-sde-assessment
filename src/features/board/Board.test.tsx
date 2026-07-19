import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Board } from './Board'

describe('Board', () => {
  it('shows a clear empty state for every column without tasks', () => {
    render(<Board tasks={[]} today={new Date('2026-07-19T12:00:00')} />)

    expect(screen.getAllByText(/clear lane/i)).toHaveLength(4)
  })
})
