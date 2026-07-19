interface SessionUser {
  id: string
}

interface AnonymousAuthResult {
  data: {
    session: { user: SessionUser } | null
  }
  error: Error | null
}

interface AnonymousSignInResult {
  data: {
    user: SessionUser | null
  }
  error: Error | null
}

export interface AnonymousAuthClient {
  auth: {
    getSession(): Promise<AnonymousAuthResult>
    signInAnonymously(): Promise<AnonymousSignInResult>
  }
}

export class AnonymousSessionError extends Error {
  constructor(action: 'restore' | 'create', cause?: Error | null) {
    const actionCopy = action === 'restore' ? 'restore' : 'create'
    const article = action === 'restore' ? 'the' : 'a'
    super(`Could not ${actionCopy} ${article} guest session.`, { cause })
    this.name = 'AnonymousSessionError'
  }
}

export async function ensureAnonymousSession(client: AnonymousAuthClient) {
  const sessionResult = await client.auth.getSession()

  if (sessionResult.error) {
    throw new AnonymousSessionError('restore', sessionResult.error)
  }

  if (sessionResult.data.session) {
    return { userId: sessionResult.data.session.user.id }
  }

  const signInResult = await client.auth.signInAnonymously()

  if (signInResult.error || !signInResult.data.user) {
    throw new AnonymousSessionError('create', signInResult.error)
  }

  return { userId: signInResult.data.user.id }
}
