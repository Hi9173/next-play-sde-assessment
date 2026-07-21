import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import type { Database } from './database.types'

export interface SupabaseEnvironment {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

export interface SupabaseConfig {
  url: string
  publishableKey: string
}

export class SupabaseConfigurationError extends Error {
  constructor() {
    super(
      'Supabase is not configured. Add the public project URL and publishable key to .env.local.',
    )
    this.name = 'SupabaseConfigurationError'
  }
}

let cachedClient: SupabaseClient<Database> | undefined

function isLegacyServiceRoleKey(key: string): boolean {
  const payload = key.split('.')[1]
  if (!payload) {
    return false
  }

  try {
    const base64 = payload
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(payload.length / 4) * 4, '=')
    const claims = JSON.parse(atob(base64)) as { role?: unknown }
    return claims.role === 'service_role'
  } catch {
    return false
  }
}

export function readSupabaseConfig(
  environment: SupabaseEnvironment,
): SupabaseConfig | null {
  const url = environment.VITE_SUPABASE_URL?.trim()
  const publishableKey =
    environment.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!url || !publishableKey) {
    return null
  }

  if (
    publishableKey.startsWith('sb_secret_') ||
    isLegacyServiceRoleKey(publishableKey)
  ) {
    throw new Error('A Supabase secret key cannot be used in the browser.')
  }

  return { url, publishableKey }
}

export function getSupabaseClient(): SupabaseClient<Database> {
  const config = readSupabaseConfig({
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY:
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  })

  if (!config) {
    throw new SupabaseConfigurationError()
  }

  cachedClient ??= createClient<Database>(config.url, config.publishableKey)
  return cachedClient
}
