import { describe, expect, it } from 'vitest'

import {
  changedPlacements,
  deriveBoardStats,
  getDueState,
  groupTasksByStatus,
  moveTask,
} from './boardModel'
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

  it('moves a task across lanes and normalizes both lane positions', () => {
    const source: Task[] = [
      { ...tasks[0], id: 'todo-a', position: 0 },
      { ...tasks[0], id: 'todo-b', position: 1 },
      {
        ...tasks[1],
        id: 'review-a',
        status: 'in_review',
        position: 0,
      },
    ]

    const moved = moveTask(source, 'todo-a', 'in_review', 1)
    const grouped = groupTasksByStatus(moved)

    expect(grouped.todo.map(({ id, position }) => ({ id, position }))).toEqual([
      { id: 'todo-b', position: 0 },
    ])
    expect(
      grouped.in_review.map(({ id, position }) => ({ id, position })),
    ).toEqual([
      { id: 'review-a', position: 0 },
      { id: 'todo-a', position: 1 },
    ])
    expect(grouped.in_review[1].status).toBe('in_review')
  })

  it('reorders within a lane and clamps the target index', () => {
    const source: Task[] = [
      { ...tasks[0], id: 'todo-a', position: 0 },
      { ...tasks[0], id: 'todo-b', position: 1 },
      { ...tasks[0], id: 'todo-c', position: 2 },
    ]

    const moved = moveTask(source, 'todo-a', 'todo', 99)

    expect(
      groupTasksByStatus(moved).todo.map(({ id, position }) => ({ id, position })),
    ).toEqual([
      { id: 'todo-b', position: 0 },
      { id: 'todo-c', position: 1 },
      { id: 'todo-a', position: 2 },
    ])
  })

  it('returns only placements that changed', () => {
    const source: Task[] = [
      { ...tasks[0], id: 'todo-a', position: 0 },
      { ...tasks[0], id: 'todo-b', position: 1 },
      { ...tasks[2], id: 'done-a', position: 0 },
    ]

    const moved = moveTask(source, 'todo-a', 'done', 1)

    expect(changedPlacements(source, moved)).toEqual([
      { id: 'todo-b', status: 'todo', position: 0 },
      { id: 'todo-a', status: 'done', position: 1 },
    ])
  })

  it('leaves the board unchanged when the task does not exist', () => {
    expect(moveTask(tasks, 'missing-task', 'done', 0)).toBe(tasks)
  })
})
