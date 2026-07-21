import { describe, expect, it } from 'vitest'

import packageJson from '../../package.json'

const wranglerFiles = import.meta.glob('../../wrangler.jsonc', {
  eager: true,
  import: 'default',
  query: '?raw',
})
const workspaceFiles = import.meta.glob('../../pnpm-workspace.yaml', {
  eager: true,
  import: 'default',
  query: '?raw',
})

describe('Cloudflare deployment configuration', () => {
  it('pins a non-interactive Wrangler deployment', () => {
    expect(packageJson.scripts.deploy).toBe('wrangler deploy')
    expect(packageJson.devDependencies.wrangler).toBe('4.112.0')

    const [workspaceText] = Object.values(workspaceFiles) as string[]
    expect(workspaceText).toBeDefined()
    expect(workspaceText).toContain('esbuild: true')
    expect(workspaceText).toContain('sharp: true')
    expect(workspaceText).toContain('workerd: true')
  })

  it('serves the Vite build as a single-page application', () => {
    const [configText] = Object.values(wranglerFiles) as string[]

    expect(configText).toBeDefined()
    expect(JSON.parse(configText ?? '{}')).toMatchObject({
      name: 'next-play-sde-assessment',
      compatibility_date: '2026-07-21',
      assets: {
        directory: './dist',
        not_found_handling: 'single-page-application',
      },
    })
  })
})
