import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { vi } from 'vitest'

import type { TaskRepository } from '../tasks/taskRepository'
import type { Label } from '../labels/types'
import { Board } from './Board'
import type { Task, TaskDraft } from './types'

const task: Task = {
  id: 'task-a',
  title: 'Tune boss phase transition',
  description: 'Smooth the state handoff.',
  status: 'todo',
  priority: 'high',
  dueDate: '2026-07-22',
  labelIds: [],
  position: 0,
}

const labels: Label[] = [
  { id: 'label-gameplay', name: 'Gameplay', color: 'cyan' },
  { id: 'label-blocked', name: 'Blocked', color: 'red' },
]

const filterTasks: Task[] = [
  { ...task, id: 'task-a', title: 'Tune boss transition', labelIds: ['label-gameplay'], position: 0 },
  {
    ...task,
    id: 'task-b',
    title: 'Mix dialogue pass',
    priority: 'normal',
    labelIds: ['label-blocked'],
    position: 1,
  },
  {
    ...task,
    id: 'task-c',
    title: 'Check save migration',
    priority: 'low',
    labelIds: ['label-gameplay', 'label-blocked'],
    position: 2,
  },
]

function repository(overrides: Partial<TaskRepository> = {}): TaskRepository {
  return {
    list: vi.fn().mockResolvedValue([task]),
    create: vi.fn().mockImplementation(
      async (_userId: string, draft: TaskDraft, position: number) => ({
        ...draft,
        id: 'task-created',
        position,
      }),
    ),
    update: vi.fn().mockImplementation(
      async (_userId: string, taskId: string, draft: TaskDraft) => ({
        ...draft,
        id: taskId,
        position: 0,
      }),
    ),
    remove: vi.fn().mockResolvedValue(undefined),
    persistPlacements: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  }
}

describe('Board', () => {
  it('shows a clear empty state for every column without tasks', () => {
    render(<Board tasks={[]} today={new Date('2026-07-19T12:00:00')} />)

    expect(screen.getAllByText(/clear lane/i)).toHaveLength(4)
  })

  it('combines label OR filtering with priority and search, then clears all filters', async () => {
    const user = userEvent.setup()
    render(<Board tasks={filterTasks} labels={labels} />)

    const gameplayFilter = screen.getByRole('button', { name: 'Gameplay' })
    const blockedFilter = screen.getByRole('button', { name: 'Blocked' })
    const normalFilter = screen.getByRole('button', { name: 'Normal' })
    const clearFilters = screen.getByRole('button', { name: /clear filters/i })

    expect(clearFilters).toBeDisabled()
    await user.click(gameplayFilter)
    expect(screen.getByRole('heading', { name: 'Tune boss transition' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Check save migration' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Mix dialogue pass' })).not.toBeInTheDocument()

    await user.click(blockedFilter)
    expect(screen.getByRole('heading', { name: 'Mix dialogue pass' })).toBeInTheDocument()

    await user.click(normalFilter)
    expect(screen.getByRole('heading', { name: 'Mix dialogue pass' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Tune boss transition' })).not.toBeInTheDocument()

    await user.type(screen.getByRole('searchbox', { name: /search tasks/i }), 'save')
    expect(screen.queryByRole('heading', { name: 'Mix dialogue pass' })).not.toBeInTheDocument()
    expect(document.querySelector('.filter-toolbar__summary')).toHaveTextContent(
      'Showing 0 of 3 tasks',
    )

    await user.click(clearFilters)
    expect(screen.getByRole('searchbox', { name: /search tasks/i })).toHaveValue('')
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)
    expect(clearFilters).toBeDisabled()
  })

  it('reorders the visible lane by due date or priority without mutating tasks', async () => {
    const user = userEvent.setup()
    const rankedTasks: Task[] = [
      { ...task, id: 'later-normal', title: 'Later normal', priority: 'normal', dueDate: '2026-07-28', position: 2 },
      { ...task, id: 'no-date-high', title: 'No date high', priority: 'high', dueDate: null, position: 0 },
      { ...task, id: 'earlier-low', title: 'Earlier low', priority: 'low', dueDate: '2026-07-23', position: 1 },
    ]
    render(<Board tasks={rankedTasks} />)
    const todoLane = screen.getByRole('region', { name: /^to do/i })
    const titles = () =>
      within(todoLane).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)

    await user.selectOptions(
      screen.getByRole('combobox', { name: /rank tasks by/i }),
      'due_date',
    )
    expect(titles()).toEqual(['Earlier low', 'Later normal', 'No date high'])

    await user.selectOptions(
      screen.getByRole('combobox', { name: /rank tasks by/i }),
      'priority',
    )
    expect(titles()).toEqual(['No date high', 'Later normal', 'Earlier low'])
  })

  it('uses friendly guest workspace copy instead of exposing the guest id', () => {
    render(
      <Board
        tasks={[]}
        connection="cloud"
        guestId="c2491853-private-id"
        taskRepository={repository()}
      />,
    )

    expect(screen.getByText('PERSONAL GUEST WORKSPACE')).toBeInTheDocument()
    expect(screen.queryByText(/c2491853/i)).not.toBeInTheDocument()
  })

  it('creates a task from the primary action and updates the summary', async () => {
    const user = userEvent.setup()
    const taskRepository = repository()
    render(
      <Board
        tasks={[]}
        connection="cloud"
        guestId="guest-1"
        taskRepository={taskRepository}
        today={new Date('2026-07-19T12:00:00')}
      />,
    )

    await user.click(screen.getByRole('button', { name: /new task/i }))
    await user.type(screen.getByLabelText(/^title/i), 'Boss arena telemetry')
    await user.click(screen.getByRole('button', { name: /create task/i }))

    expect(
      await screen.findByRole('heading', { name: 'Boss arena telemetry' }),
    ).toBeInTheDocument()
    expect(taskRepository.create).toHaveBeenCalledWith(
      'guest-1',
      expect.objectContaining({
        title: 'Boss arena telemetry',
        status: 'todo',
      }),
      0,
    )
    expect(screen.getByLabelText(/board summary/i)).toHaveTextContent(
      /1total tickets/i,
    )
  })

  it('uses the selected lane as the task starting status', async () => {
    const user = userEvent.setup()
    const taskRepository = repository()
    render(
      <Board
        tasks={[]}
        connection="cloud"
        guestId="guest-1"
        taskRepository={taskRepository}
      />,
    )

    const reviewLane = screen.getByRole('region', { name: /^in review/i })
    await user.click(
      reviewLane.querySelector<HTMLButtonElement>('.column-add')!,
    )
    expect(screen.getByLabelText(/workflow status/i)).toHaveValue('in_review')
  })

  it('edits and deletes an existing task through the task detail surface', async () => {
    const user = userEvent.setup()
    const taskRepository = repository()
    render(
      <Board
        tasks={[task]}
        connection="cloud"
        guestId="guest-1"
        taskRepository={taskRepository}
      />,
    )

    await user.click(
      screen.getByRole('button', { name: `Edit ${task.title}` }),
    )
    await user.clear(screen.getByLabelText(/^title/i))
    await user.type(screen.getByLabelText(/^title/i), 'Tune final boss transition')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(
      await screen.findByRole('heading', {
        name: 'Tune final boss transition',
      }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: /edit tune final boss transition/i }),
    )
    await user.click(screen.getByRole('button', { name: /^delete task$/i }))
    await user.click(screen.getByRole('button', { name: /confirm delete/i }))

    expect(
      screen.queryByRole('heading', { name: 'Tune final boss transition' }),
    ).not.toBeInTheDocument()
    expect(taskRepository.remove).toHaveBeenCalledWith('guest-1', 'task-a')
  })

  it('keeps preview task controls disabled', () => {
    render(<Board tasks={[task]} />)

    expect(screen.getByRole('button', { name: /new task/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: `Edit ${task.title}` })).toBeDisabled()
    expect(screen.getAllByRole('button', { name: /add task/i })).toHaveLength(4)
    expect(screen.getAllByRole('button', { name: /add task/i })[0]).toBeDisabled()
  })

  it('exposes focusable drag controls and four drop targets on the live board', () => {
    render(
      <Board
        tasks={[task]}
        connection="cloud"
        guestId="guest-1"
        taskRepository={repository()}
      />,
    )

    const moveHandle = screen.getByRole('button', {
      name: `Move ${task.title}`,
    })
    expect(moveHandle).toBeEnabled()
    expect(moveHandle).toHaveAttribute('aria-describedby')
    expect(document.querySelectorAll('[data-drop-target="true"]')).toHaveLength(4)
  })

  it('keeps an independent task preview mounted for the active drag', async () => {
    const user = userEvent.setup()
    render(
      <Board
        tasks={[task]}
        connection="cloud"
        guestId="guest-1"
        taskRepository={repository()}
      />,
    )

    const moveHandle = screen.getByRole('button', {
      name: `Move ${task.title}`,
    })
    moveHandle.focus()
    await user.keyboard('[Space]')

    await waitFor(() => {
      expect(document.querySelector('.task-card--dragging')).toBeInTheDocument()
    })
    const overlay = document.querySelector<HTMLElement>(
      '[data-dnd-overlay="true"]',
    )
    expect(overlay).toBeInTheDocument()
    expect(within(overlay!).getByText(task.title)).toBeInTheDocument()
    expect(within(overlay!).queryByRole('button')).not.toBeInTheDocument()

    await user.keyboard('[Escape]')
  })
})
