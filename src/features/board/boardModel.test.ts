import { describe, expect, it } from 'vitest'

import { deriveBoardStats, getDueState, groupTasksByStatus } from './boardModel'
import type { Task } from './types'

const tasks: Task[] = [
  {
    id: '1',
    title: 'Late',
    description: '',
    status: 'todo',
    priority: 'high',
    dueDate: '2026-07-18',
    discipline: 'QA',
    position: 0,
  },
  {
    id: '2',
    title: 'Soon',
    description: '',
    status: 'in_progress',
    priority: 'normal',
    dueDate: '2026-07-20',
    discipline: 'Design',
    position: 0,
  },
  {
    id: '3',
    title: 'Done',
    description: '',
    status: 'done',
    priority: 'low',
    dueDate: '2026-07-10',
    discipline: 'Audio',
    position: 0,
  },
]

describe('board model', () => {
  it('groups every task into its workflow status', () => {
    const grouped = groupTasksByStatus(tasks)

    expect(grouped.todo.map((task) => task.id)).toEqual(['1'])
    expect(grouped.in_progress.map((task) => task.id)).toEqual(['2'])
    expect(grouped.in_review).toEqual([])
    expect(grouped.done.map((task) => task.id)).toEqual(['3'])
  })

  it('treats completed work as complete even when its due date passed', () => {
    expect(getDueState(tasks[2], new Date('2026-07-19T12:00:00'))).toBe(
      'complete',
    )
  })

  it('derives completion and risk statistics', () => {
    expect(
      deriveBoardStats(tasks, new Date('2026-07-19T12:00:00')),
    ).toEqual({
      total: 3,
      completed: 1,
      atRisk: 2,
      completionPercent: 33,
    })
  })
})
