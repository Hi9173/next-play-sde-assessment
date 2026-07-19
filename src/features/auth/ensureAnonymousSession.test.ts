import { describe, expect, it, vi } from 'vitest'

import { ensureAnonymousSession } from './ensureAnonymousSession'

function createAuthClient({
  existingUserId,
  createdUserId,
  restoreError,
  createError,
}: {
  existingUserId?: string
  createdUserId?: string
  restoreError?: Error
  createError?: Error
} = {}) {
  return {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: {
          session: existingUserId ? { user: { id: existingUserId } } : null,
        },
        error: restoreError ?? null,
      }),
      signInAnonymously: vi.fn().mockResolvedValue({
        data: {
          user: createdUserId ? { id: createdUserId } : null,
        },
        error: createError ?? null,
      }),
    },
  }
}

describe('ensureAnonymousSession', () => {
  it('reuses an existing session without creating another guest', async () => {
    const client = createAuthClient({ existingUserId: 'guest-1' })

    await expect(ensureAnonymousSession(client)).resolves.toEqual({
      userId: 'guest-1',
    })
    expect(client.auth.signInAnonymously).not.toHaveBeenCalled()
  })

  it('creates a guest when no session exists', async () => {
    const client = createAuthClient({ createdUserId: 'guest-2' })

    await expect(ensureAnonymousSession(client)).resolves.toEqual({
      userId: 'guest-2',
    })
    expect(client.auth.signInAnonymously).toHaveBeenCalledOnce()
  })

  it('explains when an existing session cannot be restored', async () => {
    const client = createAuthClient({
      restoreError: new Error('storage unavailable'),
    })

    await expect(ensureAnonymousSession(client)).rejects.toThrow(
      /could not restore the guest session/i,
    )
  })

  it('explains when a new anonymous user cannot be created', async () => {
    const client = createAuthClient({
      createError: new Error('anonymous sign-ins disabled'),
    })

    await expect(ensureAnonymousSession(client)).rejects.toThrow(
      /could not create a guest session/i,
    )
  })
})
