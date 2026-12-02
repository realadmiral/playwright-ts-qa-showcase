import { requireEnv } from './env'
import { loginErrors } from './messages'

export type User = { username: string; password: string }

const password = requireEnv('SAUCE_PASSWORD')

export const users = {
    standard: { username: requireEnv('SAUCE_USERNAME'), password },
    lockedOut: { username: requireEnv('SAUCE_LOCKED_OUT_USERNAME'), password },
    // Deliberately invalid inputs for negative tests — test data, not environment settings.
    wrongPassword: { username: requireEnv('SAUCE_USERNAME'), password: 'wrong_password' },
    noUsername: { username: '', password },
} satisfies Record<string, User>

/** Credentials the app must reject and the error each one gets. */
export const rejectedLogins = [
    { case: 'locked-out user', user: users.lockedOut, error: loginErrors.lockedOut },
    { case: 'wrong password', user: users.wrongPassword, error: loginErrors.wrongCredentials },
    { case: 'empty username', user: users.noUsername, error: loginErrors.usernameRequired },
]
