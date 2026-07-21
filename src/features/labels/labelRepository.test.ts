import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'

import type { Database, LabelRow } from '../../lib/supabase/database.types'
import { createLabelRepository } from './labelRepository'

const labelRow: LabelRow = {
  id: 'label-1',
  name: 'Gameplay',
  color: 'cyan',
  user_id: 'guest-1',
  created_at: '2026-07-20T12:00:00.000Z',
  updated_at: '2026-07-20T12:00:00.000Z',
}

function listClient(result: {
  data: LabelRow[] | null
  error: { message: string } | null
}) {
  const order = vi.fn().mockResolvedValue(result)
  const eq = vi.fn().mockReturnValue({ order })
  const select = vi.fn().mockReturnValue({ eq })
  const from = vi.fn().mockReturnValue({ select })

  return {
    client: { from } as unknown as SupabaseClient<Database>,
    from,
    select,
    eq,
    order,
  }
}

function mutationClient(result: {
  data: LabelRow | { id: string } | null
  error: { message: string } | null
}) {
  const single = vi.fn().mockResolvedValue(result)
  const select = vi.fn().mockReturnValue({ single })
  const eq = vi.fn()
  const chain = { eq, select }
  eq.mockReturnValue(chain)
  const insert = vi.fn().mockReturnValue({ select })
  const update = vi.fn().mockReturnValue(chain)
  const remove = vi.fn().mockReturnValue(chain)
  const from = vi.fn().mockReturnValue({ insert, update, delete: remove })

  return {
    client: { from } as unknown as SupabaseClient<Database>,
    from,
    insert,
    update,
    remove,
    eq,
    select,
  }
}

describe('createLabelRepository', () => {
  it('loads and maps only the active guest labels in name order', async () => {
    const query = listClient({ data: [labelRow], error: null })

    await expect(
      createLabelRepository(query.client).list('guest-1'),
    ).resolves.toEqual([
      { id: 'label-1', name: 'Gameplay', color: 'cyan' },
    ])
    expect(query.from).toHaveBeenCalledWith('labels')
    expect(query.select).toHaveBeenCalledWith('*')
    expect(query.eq).toHaveBeenCalledWith('user_id', 'guest-1')
    expect(query.order).toHaveBeenCalledWith('name', { ascending: true })
  })

  it('creates a trimmed owner-scoped label', async () => {
    const query = mutationClient({ data: labelRow, error: null })

    await createLabelRepository(query.client).create('guest-1', {
      name: '  Gameplay  ',
      color: 'cyan',
    })

    expect(query.insert).toHaveBeenCalledWith({
      name: 'Gameplay',
      color: 'cyan',
      user_id: 'guest-1',
    })
    expect(query.select).toHaveBeenCalledWith('*')
  })

  it('updates a label only when both its id and owner match', async () => {
    const query = mutationClient({ data: labelRow, error: null })

    await createLabelRepository(query.client).update('guest-1', 'label-1', {
      name: '  Gameplay  ',
      color: 'blue',
    })

    expect(query.update).toHaveBeenCalledWith({
      name: 'Gameplay',
      color: 'blue',
    })
    expect(query.eq).toHaveBeenNthCalledWith(1, 'id', 'label-1')
    expect(query.eq).toHaveBeenNthCalledWith(2, 'user_id', 'guest-1')
  })

  it('deletes a label only when both its id and owner match', async () => {
    const query = mutationClient({ data: { id: 'label-1' }, error: null })

    await createLabelRepository(query.client).remove('guest-1', 'label-1')

    expect(query.remove).toHaveBeenCalledOnce()
    expect(query.eq).toHaveBeenNthCalledWith(1, 'id', 'label-1')
    expect(query.eq).toHaveBeenNthCalledWith(2, 'user_id', 'guest-1')
    expect(query.select).toHaveBeenCalledWith('id')
  })

  it('rejects unsupported stored colors and operation failures', async () => {
    const invalidColor = listClient({
      data: [{ ...labelRow, color: 'orange' }],
      error: null,
    })
    const failedCreate = mutationClient({
      data: null,
      error: { message: 'duplicate label' },
    })

    await expect(
      createLabelRepository(invalidColor.client).list('guest-1'),
    ).rejects.toThrow(/unable to load your labels/i)
    await expect(
      createLabelRepository(failedCreate.client).create('guest-1', {
        name: 'Gameplay',
        color: 'cyan',
      }),
    ).rejects.toThrow(/unable to create the label/i)
  })
})
