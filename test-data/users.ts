import { requireEnv } from './env'

export type User = { username: string; password: string }

const password = requireEnv('SAUCE_PASSWORD')

export const users = {
    standard: { username: requireEnv('SAUCE_USERNAME'), password },
    lockedOut: { username: requireEnv('SAUCE_LOCKED_OUT_USERNAME'), password },
    // Deliberately invalid inputs for negative tests — test data, not environment settings.
    wrongPassword: { username: requireEnv('SAUCE_USERNAME'), password: 'wrong_password' },
    noUsername: { username: '', password },
    noPassword: { username: requireEnv('SAUCE_USERNAME'), password: '' },
} satisfies Record<string, User>
