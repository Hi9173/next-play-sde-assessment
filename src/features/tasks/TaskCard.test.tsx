import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { Task } from '../board/types'
import type { Label } from '../labels/types'
import { TaskCardPreview } from './TaskCard'

const task: Task = {
  id: 'task-card-a',
  title: 'Profile hub-world traversal',
  description: 'Capture GPU timings across the market.',
  status: 'in_progress',
  priority: 'normal',
  dueDate: '2026-07-24',
  position: 0,
  labelIds: ['label-audio'],
}

const audioLabel: Label = {
  id: 'label-audio',
  name: 'Audio',
  color: 'blue',
}

describe('TaskCardPreview', () => {
  it('uses the first label color as its accent and has no discipline badge', () => {
    const { container } = render(
      <TaskCardPreview
        task={task}
        today={new Date('2026-07-21T12:00:00')}
        labels={[audioLabel]}
      />,
    )

    const card = container.querySelector('article')
    expect(card).toHaveClass('task-card--label-blue')
    expect(screen.getByText('Audio')).toBeInTheDocument()
    expect(screen.queryByText(task.id)).not.toBeInTheDocument()
    expect(container.querySelector('.task-card__topline')).not.toBeInTheDocument()
    expect(container.querySelector('.discipline-tag')).not.toBeInTheDocument()
  })

  it('uses the neutral accent when it has no labels', () => {
    const { container } = render(
      <TaskCardPreview
        task={{ ...task, labelIds: [] }}
        today={new Date('2026-07-21T12:00:00')}
      />,
    )

    const card = container.querySelector('article')
    expect(card?.className).not.toMatch(/task-card--label-/)
  })
})
