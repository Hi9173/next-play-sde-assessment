import { useCallback, useRef, useState } from 'react'

import type { LabelRepository } from './labelRepository'
import type { Label, LabelDraft } from './types'

export class LabelMutationBusyError extends Error {
  constructor() {
    super('Finish the current label update before starting another.')
    this.name = 'LabelMutationBusyError'
  }
}

function sortLabels(labels: Label[]): Label[] {
  return [...labels].sort((left, right) => left.name.localeCompare(right.name))
}

export function useLabels(
  initialLabels: Label[],
  userId: string,
  repository: LabelRepository,
  onLabelDeleted: (labelId: string) => void,
) {
  const [labels, setLabels] = useState(() => sortLabels(initialLabels))
  const [isMutating, setIsMutating] = useState(false)
  const labelsRef = useRef(labels)
  const mutationRef = useRef(false)

  const commitLabels = useCallback((nextLabels: Label[]) => {
    const sortedLabels = sortLabels(nextLabels)
    labelsRef.current = sortedLabels
    setLabels(sortedLabels)
  }, [])

  const beginMutation = useCallback(() => {
    if (mutationRef.current) {
      throw new LabelMutationBusyError()
    }

    mutationRef.current = true
    setIsMutating(true)
  }, [])

  const finishMutation = useCallback(() => {
    mutationRef.current = false
    setIsMutating(false)
  }, [])

  const createLabel = useCallback(
    async (draft: LabelDraft): Promise<Label> => {
      beginMutation()
      try {
        const storedLabel = await repository.create(userId, draft)
        commitLabels([...labelsRef.current, storedLabel])
        return storedLabel
      } finally {
        finishMutation()
      }
    },
    [beginMutation, commitLabels, finishMutation, repository, userId],
  )

  const updateLabel = useCallback(
    async (labelId: string, draft: LabelDraft): Promise<Label> => {
      beginMutation()
      const snapshot = labelsRef.current
      commitLabels(
        snapshot.map((label) =>
          label.id === labelId ? { ...label, ...draft } : label,
        ),
      )

      try {
        const storedLabel = await repository.update(userId, labelId, draft)
        commitLabels(
          labelsRef.current.map((label) =>
            label.id === labelId ? storedLabel : label,
          ),
        )
        return storedLabel
      } catch (error) {
        commitLabels(snapshot)
        throw error
      } finally {
        finishMutation()
      }
    },
    [beginMutation, commitLabels, finishMutation, repository, userId],
  )

  const deleteLabel = useCallback(
    async (labelId: string): Promise<void> => {
      beginMutation()
      const snapshot = labelsRef.current
      commitLabels(snapshot.filter((label) => label.id !== labelId))

      try {
        await repository.remove(userId, labelId)
        onLabelDeleted(labelId)
      } catch (error) {
        commitLabels(snapshot)
        throw error
      } finally {
        finishMutation()
      }
    },
    [
      beginMutation,
      commitLabels,
      finishMutation,
      onLabelDeleted,
      repository,
      userId,
    ],
  )

  return {
    labels,
    isMutating,
    createLabel,
    updateLabel,
    deleteLabel,
  }
}
