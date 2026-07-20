import type { TaskDraft, TaskDraftErrors } from '../board/types'

function isValidDateString(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return false
  }

  const [, yearText, monthText, dayText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const parsed = new Date(Date.UTC(year, month - 1, day))

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

export function validateTaskDraft(draft: TaskDraft): TaskDraftErrors {
  const errors: TaskDraftErrors = {}
  const title = draft.title.trim()
  const description = draft.description.trim()

  if (!title) {
    errors.title = 'Enter a task title.'
  } else if (title.length > 120) {
    errors.title = 'Keep the title under 120 characters.'
  }

  if (description.length > 500) {
    errors.description = 'Keep the description under 500 characters.'
  }

  if (draft.dueDate && !isValidDateString(draft.dueDate)) {
    errors.dueDate = 'Choose a valid due date.'
  }

  return errors
}
