import { useCallback, useRef, useState } from 'react'

import type { TaskRepository } from '../tasks/taskRepository'
import {
  changedPlacements,
  groupTasksByStatus,
  moveTask as calculateMove,
} from './boardModel'
import type { Task, TaskDraft, TaskStatus } from './types'

export interface BoardNotice {
  tone: 'success' | 'error'
  message: string
}

let optimisticSequence = 0

function nextOptimisticId(): string {
  optimisticSequence += 1
  return `optimistic-${optimisticSequence}`
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

export class TaskMutationBusyError extends Error {
  constructor() {
    super('Finish the current board update before starting another.')
    this.name = 'TaskMutationBusyError'
  }
}

export function useTaskBoard(
  initialTasks: Task[],
  userId: string,
  repository: TaskRepository,
) {
  const [tasks, setTasks] = useState(initialTasks)
  const [notice, setNotice] = useState<BoardNotice | null>(null)
  const [isMutating, setIsMutating] = useState(false)
  const tasksRef = useRef(initialTasks)
  const mutationRef = useRef(false)

  const commitTasks = useCallback((nextTasks: Task[]) => {
    tasksRef.current = nextTasks
    setTasks(nextTasks)
  }, [])

  const beginMutation = useCallback(() => {
    if (mutationRef.current) {
      throw new TaskMutationBusyError()
    }

    mutationRef.current = true
    setIsMutating(true)
    setNotice(null)
  }, [])

  const finishMutation = useCallback(() => {
    mutationRef.current = false
    setIsMutating(false)
  }, [])

  const dismissNotice = useCallback(() => setNotice(null), [])

  const removeLabelFromTasks = useCallback(
    (labelId: string) => {
      commitTasks(
        tasksRef.current.map((task) => ({
          ...task,
          labelIds: (task.labelIds ?? []).filter(
            (taskLabelId) => taskLabelId !== labelId,
          ),
        })),
      )
    },
    [commitTasks],
  )

  const createTask = useCallback(
    async (draft: TaskDraft): Promise<Task> => {
      beginMutation()
      const snapshot = tasksRef.current
      const position = groupTasksByStatus(snapshot)[draft.status].length
      const optimisticTask: Task = {
        ...draft,
        id: nextOptimisticId(),
        position,
      }

      commitTasks([...snapshot, optimisticTask])

      try {
        const storedTask = await repository.create(userId, draft, position)
        commitTasks(
          tasksRef.current.map((task) =>
            task.id === optimisticTask.id ? storedTask : task,
          ),
        )
        setNotice({ tone: 'success', message: 'Task created.' })
        return storedTask
      } catch (error) {
        commitTasks(snapshot)
        throw error
      } finally {
        finishMutation()
      }
    },
    [beginMutation, commitTasks, finishMutation, repository, userId],
  )

  const updateTask = useCallback(
    async (taskId: string, draft: TaskDraft): Promise<Task> => {
      const snapshot = tasksRef.current
      const existing = snapshot.find((task) => task.id === taskId)
      if (!existing) {
        throw new Error('The selected task is no longer on this board.')
      }

      beginMutation()
      commitTasks(
        snapshot.map((task) =>
          task.id === taskId ? { ...existing, ...draft } : task,
        ),
      )

      try {
        const storedTask = await repository.update(userId, taskId, draft)
        commitTasks(
          tasksRef.current.map((task) =>
            task.id === taskId ? storedTask : task,
          ),
        )
        setNotice({ tone: 'success', message: 'Task changes saved.' })
        return storedTask
      } catch (error) {
        commitTasks(snapshot)
        throw error
      } finally {
        finishMutation()
      }
    },
    [beginMutation, commitTasks, finishMutation, repository, userId],
  )

  const deleteTask = useCallback(
    async (taskId: string): Promise<void> => {
      const snapshot = tasksRef.current
      if (!snapshot.some((task) => task.id === taskId)) {
        return
      }

      beginMutation()
      commitTasks(snapshot.filter((task) => task.id !== taskId))

      try {
        await repository.remove(userId, taskId)
        setNotice({ tone: 'success', message: 'Task deleted.' })
      } catch (error) {
        commitTasks(snapshot)
        throw error
      } finally {
        finishMutation()
      }
    },
    [beginMutation, commitTasks, finishMutation, repository, userId],
  )

  const moveTask = useCallback(
    async (
      taskId: string,
      targetStatus: TaskStatus,
      targetIndex: number,
    ): Promise<boolean> => {
      const snapshot = tasksRef.current
      const nextTasks = calculateMove(
        snapshot,
        taskId,
        targetStatus,
        targetIndex,
      )
      if (nextTasks === snapshot) {
        return true
      }

      beginMutation()
      commitTasks(nextTasks)

      try {
        await repository.persistPlacements(
          userId,
          changedPlacements(snapshot, nextTasks),
        )
        setNotice({ tone: 'success', message: 'Task position saved.' })
        return true
      } catch (error) {
        commitTasks(snapshot)
        setNotice({
          tone: 'error',
          message: errorMessage(error, 'The task move could not be saved.'),
        })
        return false
      } finally {
        finishMutation()
      }
    },
    [beginMutation, commitTasks, finishMutation, repository, userId],
  )

  return {
    tasks,
    notice,
    isMutating,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    dismissNotice,
    removeLabelFromTasks,
  }
}
