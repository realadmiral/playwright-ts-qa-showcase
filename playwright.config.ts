import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'
import { requireEnv } from './test-data/env'

// Node's built-in loader (no dotenv dependency); variables already set in the environment win.
if (existsSync('.env')) process.loadEnvFile('.env')

const isCI = !!process.env.CI

export default defineConfig({
    fullyParallel: true,
    forbidOnly: isCI,
    retries: isCI ? 2 : 0,
    reporter: [
        ['list'],
        ['html', { open: 'never', outputFolder: 'playwright-report' }],
        ...(isCI ? [['github'] as const] : []),
    ],
    use: {
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        {
            name: 'ui',
            testDir: './tests/ui',
            use: {
                ...devices['Desktop Chrome'],
                baseURL: requireEnv('UI_BASE_URL'),
                testIdAttribute: 'data-test',
                // storageState comes from a worker fixture: the task allows exactly 2 projects, so no `setup` project.
            },
        },
        {
            name: 'api',
            testDir: './tests/api',
            use: {
                baseURL: requireEnv('API_BASE_URL'),
                extraHTTPHeaders: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
            },
        },
    ],
})
