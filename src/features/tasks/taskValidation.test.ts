import { describe, expect, it } from 'vitest'

import type { TaskDraft } from '../board/types'
import { validateTaskDraft } from './taskValidation'

function validDraft(overrides: Partial<TaskDraft> = {}): TaskDraft {
  return {
    title: 'Combat tutorial polish',
    description: 'Tighten the encounter prompts before release.',
    status: 'todo',
    priority: 'normal',
    dueDate: null,
    discipline: 'Design',
    ...overrides,
  }
}

describe('validateTaskDraft', () => {
  it('requires a trimmed title', () => {
    expect(validateTaskDraft(validDraft({ title: '   ' }))).toEqual({
      title: 'Enter a task title.',
    })
  })

  it('limits title and description lengths', () => {
    expect(
      validateTaskDraft(
        validDraft({
          title: 'T'.repeat(121),
          description: 'D'.repeat(501),
        }),
      ),
    ).toEqual({
      title: 'Keep the title under 120 characters.',
      description: 'Keep the description under 500 characters.',
    })
  })

  it('accepts optional copy and a valid past due date', () => {
    expect(
      validateTaskDraft(
        validDraft({ description: '', dueDate: '2026-07-01' }),
      ),
    ).toEqual({})
  })

  it('rejects an impossible calendar date', () => {
    expect(
      validateTaskDraft(validDraft({ dueDate: '2026-02-31' })),
    ).toEqual({ dueDate: 'Choose a valid due date.' })
  })
})
