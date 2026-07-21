import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Task } from '../board/types'
import type { Label } from '../labels/types'
import { TaskDialog } from './TaskDialog'

const task: Task = {
  id: 'task-a',
  title: 'Tune boss phase transition',
  description: 'Smooth the state handoff.',
  status: 'in_progress',
  priority: 'high',
  dueDate: '2026-07-24',
  position: 0,
  labelIds: [],
}

const labels: Label[] = [
  { id: 'label-gameplay', name: 'Gameplay', color: 'cyan' },
  { id: 'label-audio', name: 'Audio', color: 'blue' },
]

describe('TaskDialog', () => {
  it('locks page scrolling while open and restores it when closed', () => {
    document.body.style.overflow = 'scroll'

    const { unmount } = render(
      <TaskDialog
        mode="create"
        initialStatus="todo"
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(document.body).toHaveStyle({ overflow: 'hidden' })

    unmount()
    expect(document.body).toHaveStyle({ overflow: 'scroll' })
    document.body.style.overflow = ''
  })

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

    expect(screen.queryByLabelText(/discipline/i)).not.toBeInTheDocument()
    expect(screen.getByText(/^labels$/i)).toBeInTheDocument()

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
      labelIds: [],
    })
    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('discipline')
  })

  it('submits every label selected while creating a task', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <TaskDialog
        mode="create"
        initialStatus="todo"
        labels={labels}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    )

    const gameplayLabel = screen.getByRole('button', { name: 'Gameplay' })
    const audioLabel = screen.getByRole('button', { name: 'Audio' })

    expect(gameplayLabel).toHaveAttribute('aria-pressed', 'false')
    expect(audioLabel).toHaveAttribute('aria-pressed', 'false')

    await user.type(screen.getByLabelText(/^title/i), 'Polish combat audio')
    await user.click(gameplayLabel)
    await user.click(audioLabel)

    expect(gameplayLabel).toHaveAttribute('aria-pressed', 'true')
    expect(audioLabel).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: /create task/i }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        labelIds: ['label-gameplay', 'label-audio'],
      }),
    )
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

  it('preselects assigned labels and submits an unassigned label', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const onClose = vi.fn()

    render(
      <TaskDialog
        mode="edit"
        task={{
          ...task,
          labelIds: ['label-gameplay', 'label-audio'],
        }}
        labels={labels}
        onSubmit={onSubmit}
        onDelete={vi.fn()}
        onClose={onClose}
      />,
    )

    const gameplayLabel = screen.getByRole('button', { name: 'Gameplay' })
    const audioLabel = screen.getByRole('button', { name: 'Audio' })

    expect(gameplayLabel).toHaveAttribute('aria-pressed', 'true')
    expect(audioLabel).toHaveAttribute('aria-pressed', 'true')

    await user.click(audioLabel)

    expect(gameplayLabel).toHaveAttribute('aria-pressed', 'true')
    expect(audioLabel).toHaveAttribute('aria-pressed', 'false')

    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ labelIds: ['label-gameplay'] }),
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
