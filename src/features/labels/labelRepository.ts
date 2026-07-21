import type { SupabaseClient } from '@supabase/supabase-js'

import { getSupabaseClient } from '../../lib/supabase/client'
import type { Database, LabelRow } from '../../lib/supabase/database.types'
import type { Label, LabelDraft } from './types'
import { isLabelColor } from './types'

export interface LabelRepository {
  list(userId: string): Promise<Label[]>
  create(userId: string, draft: LabelDraft): Promise<Label>
  update(userId: string, labelId: string, draft: LabelDraft): Promise<Label>
  remove(userId: string, labelId: string): Promise<void>
}

type LabelOperation = 'load' | 'create' | 'update' | 'delete'

const errorMessages: Record<LabelOperation, string> = {
  load: 'Unable to load your labels. Check your connection and try again.',
  create: 'Unable to create the label. Use a unique name and try again.',
  update: 'Unable to save the label changes.',
  delete: 'Unable to delete the label.',
}

export class LabelRepositoryError extends Error {
  constructor(operation: LabelOperation, cause: unknown) {
    super(errorMessages[operation], { cause })
    this.name = 'LabelRepositoryError'
  }
}

function mapLabelRow(row: LabelRow): Label {
  if (!isLabelColor(row.color)) {
    throw new LabelRepositoryError(
      'load',
      new Error(`Unsupported label color: ${row.color}`),
    )
  }

  return {
    id: row.id,
    name: row.name,
    color: row.color,
  }
}

function mapLabelDraft(draft: LabelDraft) {
  return {
    name: draft.name.trim(),
    color: draft.color,
  }
}

export function createLabelRepository(
  client: SupabaseClient<Database>,
): LabelRepository {
  return {
    async list(userId) {
      const { data, error } = await client
        .from('labels')
        .select('*')
        .eq('user_id', userId)
        .order('name', { ascending: true })

      if (error) {
        throw new LabelRepositoryError('load', error)
      }

      return (data ?? []).map(mapLabelRow)
    },

    async create(userId, draft) {
      const { data, error } = await client
        .from('labels')
        .insert({ ...mapLabelDraft(draft), user_id: userId })
        .select('*')
        .single()

      if (error || !data) {
        throw new LabelRepositoryError('create', error)
      }

      return mapLabelRow(data)
    },

    async update(userId, labelId, draft) {
      const { data, error } = await client
        .from('labels')
        .update(mapLabelDraft(draft))
        .eq('id', labelId)
        .eq('user_id', userId)
        .select('*')
        .single()

      if (error || !data) {
        throw new LabelRepositoryError('update', error)
      }

      return mapLabelRow(data)
    },

    async remove(userId, labelId) {
      const { data, error } = await client
        .from('labels')
        .delete()
        .eq('id', labelId)
        .eq('user_id', userId)
        .select('id')
        .single()

      if (error || !data) {
        throw new LabelRepositoryError('delete', error)
      }
    },
  }
}

function liveRepository(): LabelRepository {
  return createLabelRepository(getSupabaseClient())
}

export const liveLabelRepository: LabelRepository = {
  list: (userId) => liveRepository().list(userId),
  create: (userId, draft) => liveRepository().create(userId, draft),
  update: (userId, labelId, draft) =>
    liveRepository().update(userId, labelId, draft),
  remove: (userId, labelId) => liveRepository().remove(userId, labelId),
}
