import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { LabelManagerDialog } from './LabelManagerDialog'

describe('LabelManagerDialog', () => {
  it('locks page scrolling while the label manager is open', () => {
    const { unmount } = render(
      <LabelManagerDialog
        labels={[]}
        usageCounts={{}}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(document.body).toHaveStyle({ overflow: 'hidden' })

    unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('presents creation controls as a compact strip and labels as cards', () => {
    const { container } = render(
      <LabelManagerDialog
        labels={[
          { id: 'label-1', name: 'Gameplay', color: 'cyan' },
          { id: 'label-2', name: 'Blocked', color: 'red' },
        ]}
        usageCounts={{ 'label-1': 3, 'label-2': 1 }}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(container.querySelector('.label-dialog__creator')).toContainElement(
      screen.getByRole('button', { name: /create label/i }),
    )

    const labelList = screen.getByRole('list', { name: /your labels/i })
    const cards = within(labelList).getAllByRole('listitem')
    expect(cards).toHaveLength(2)
    expect(cards[0]).toHaveClass('label-dialog__card')
    expect(cards[1]).toHaveClass('label-dialog__card')
  })

  it('enters edit mode when the user clicks an existing label card', async () => {
    const user = userEvent.setup()

    render(
      <LabelManagerDialog
        labels={[{ id: 'label-1', name: 'Gameplay', color: 'cyan' }]}
        usageCounts={{ 'label-1': 3 }}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    await user.click(screen.getByText('Gameplay'))

    expect(screen.getByLabelText(/rename label/i)).toHaveValue('Gameplay')
    expect(screen.getByRole('button', { name: /save label/i })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /cancel edit/i }),
    ).not.toBeInTheDocument()
  })

  it('creates a trimmed label with the selected color', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)

    render(
      <LabelManagerDialog
        labels={[]}
        usageCounts={{}}
        onCreate={onCreate}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText(/new label/i), '  Blocked  ')
    await user.click(screen.getByRole('button', { name: 'Red' }))
    await user.click(screen.getByRole('button', { name: /create label/i }))

    expect(onCreate).toHaveBeenCalledWith({ name: 'Blocked', color: 'red' })
    expect(screen.getByLabelText(/new label/i)).toHaveValue('')
  })

  it('saves edits started from a label card', async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)

    render(
      <LabelManagerDialog
        labels={[{ id: 'label-1', name: 'Gameplay', color: 'cyan' }]}
        usageCounts={{ 'label-1': 2 }}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    await user.click(screen.getByText('Gameplay'))
    await user.clear(screen.getByLabelText(/rename label/i))
    await user.type(screen.getByLabelText(/rename label/i), 'Combat')
    await user.click(screen.getByRole('button', { name: 'Blue' }))
    await user.click(screen.getByRole('button', { name: /save label/i }))

    expect(onUpdate).toHaveBeenCalledWith('label-1', {
      name: 'Combat',
      color: 'blue',
    })
  })

  it('requires confirmation before deleting a label', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn().mockResolvedValue(undefined)

    render(
      <LabelManagerDialog
        labels={[{ id: 'label-1', name: 'Gameplay', color: 'cyan' }]}
        usageCounts={{ 'label-1': 2 }}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
        onDelete={onDelete}
        onClose={vi.fn()}
      />,
    )

    await user.click(
      screen.getByRole('button', { name: /delete gameplay/i }),
    )
    expect(screen.getByText(/delete\?/i)).toBeInTheDocument()
    expect(onDelete).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: /^confirm$/i }))

    expect(onDelete).toHaveBeenCalledWith('label-1')
  })
})
