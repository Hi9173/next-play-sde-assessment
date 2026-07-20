import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Task } from '../board/types'
import { TaskDialog } from './TaskDialog'

const task: Task = {
  id: 'task-a',
  title: 'Tune boss phase transition',
  description: 'Smooth the state handoff.',
  status: 'in_progress',
  priority: 'high',
  dueDate: '2026-07-24',
  discipline: 'Design',
  position: 0,
}

describe('TaskDialog', () => {
  it('keeps the create dialog open and focuses a blank title error', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <TaskDialog
        mode="create"
        initialStatus="todo"
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /create task/i }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByLabelText(/^title/i)).toHaveFocus()
    expect(screen.getByText(/enter a task title/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('keeps entered values and shows an actionable persistence failure', async () => {
    const user = userEvent.setup()
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new Error('Create failed while offline.'))

    render(
      <TaskDialog
        mode="create"
        initialStatus="in_review"
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText(/^title/i), 'Boss arena telemetry')
    await user.type(
      screen.getByLabelText(/description/i),
      'Capture damage-source events.',
    )
    await user.selectOptions(screen.getByLabelText(/priority/i), 'high')
    await user.selectOptions(screen.getByLabelText(/discipline/i), 'QA')
    await user.type(screen.getByLabelText(/due date/i), '2026-07-30')
    await user.click(screen.getByRole('button', { name: /create task/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /create failed while offline/i,
    )
    expect(screen.getByLabelText(/^title/i)).toHaveValue(
      'Boss arena telemetry',
    )
    expect(screen.getByLabelText(/workflow status/i)).toHaveValue('in_review')
    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Boss arena telemetry',
      description: 'Capture damage-source events.',
      status: 'in_review',
      priority: 'high',
      dueDate: '2026-07-30',
      discipline: 'QA',
    })
  })

  it('populates an existing task and submits edited fields', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const onClose = vi.fn()

    render(
      <TaskDialog
        mode="edit"
        task={task}
        onSubmit={onSubmit}
        onDelete={vi.fn()}
        onClose={onClose}
      />,
    )

    expect(screen.getByLabelText(/^title/i)).toHaveValue(task.title)
    expect(screen.getByLabelText(/workflow status/i)).toHaveValue(
      'in_progress',
    )

    await user.clear(screen.getByLabelText(/^title/i))
    await user.type(screen.getByLabelText(/^title/i), 'Tune final boss transition')
    await user.selectOptions(screen.getByLabelText(/workflow status/i), 'done')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Tune final boss transition',
        status: 'done',
      }),
    )
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('requires explicit confirmation before deleting', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn().mockResolvedValue(undefined)
    const onClose = vi.fn()

    render(
      <TaskDialog
        mode="edit"
        task={task}
        onSubmit={vi.fn()}
        onDelete={onDelete}
        onClose={onClose}
      />,
    )

    await user.click(screen.getByRole('button', { name: /^delete task$/i }))
    expect(screen.getByText(/delete this task/i)).toBeInTheDocument()
    expect(onDelete).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: /confirm delete/i }))

    expect(onDelete).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes with Escape and restores focus to the opener', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const opener = document.createElement('button')
    opener.textContent = 'Open task'
    document.body.append(opener)
    opener.focus()

    const { unmount } = render(
      <TaskDialog
        mode="create"
        initialStatus="todo"
        onSubmit={vi.fn()}
        onClose={onClose}
      />,
    )

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()

    unmount()
    expect(opener).toHaveFocus()
    opener.remove()
  })
})
