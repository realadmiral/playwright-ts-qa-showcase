/** Reads a required setting; no fallback values in code, so a missing .env fails loudly instead of silently. */
export function requireEnv(name: string): string {
    const value = process.env[name]
    if (!value) throw new Error(`Missing env var ${name} — copy .env.example to .env`)
    return value
}
