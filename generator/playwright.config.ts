import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'
import { requireEnv } from '../test-data/env'

// Runs the generated drafts only; kept apart so the main config keeps exactly two projects (ui, api).
if (existsSync('.env')) process.loadEnvFile('.env')

export default defineConfig({
    testDir: './generated',
    reporter: 'list',
    projects: [
        {
            name: 'generated-ui',
            testMatch: '**/*.ui.spec.ts',
            use: { ...devices['Desktop Chrome'], baseURL: requireEnv('UI_BASE_URL'), testIdAttribute: 'data-test' },
        },
        {
            name: 'generated-api',
            testMatch: '**/*.api.spec.ts',
            use: {
                baseURL: requireEnv('API_BASE_URL'),
                extraHTTPHeaders: { Accept: 'application/json', 'Content-Type': 'application/json' },
            },
        },
    ],
})
