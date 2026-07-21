import { describe, expect, it } from 'vitest'

import { readSupabaseConfig } from './client'

describe('readSupabaseConfig', () => {
  it('returns a trimmed public browser configuration', () => {
    expect(
      readSupabaseConfig({
        VITE_SUPABASE_URL: '  https://example.supabase.co  ',
        VITE_SUPABASE_PUBLISHABLE_KEY: '  sb_publishable_example  ',
      }),
    ).toEqual({
      url: 'https://example.supabase.co',
      publishableKey: 'sb_publishable_example',
    })
  })

  it('returns null when either public value is missing', () => {
    expect(readSupabaseConfig({})).toBeNull()
    expect(
      readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
      }),
    ).toBeNull()
  })

  it('rejects a Supabase secret key from browser configuration', () => {
    expect(() =>
      readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_do_not_expose',
      }),
    ).toThrow(/secret key/i)
  })

  it('rejects a legacy service-role JWT from browser configuration', () => {
    expect(() =>
      readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY:
          'header.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature',
      }),
    ).toThrow(/secret key/i)
  })
})
