/**
 * Test-case → Playwright test pipeline.
 *   node generator/generate-test.mts <test-case.md> [--force] [--repair N] [--model M] [--no-ground] [--no-run]
 *   node generator/generate-test.mts <test-case.md> --check   (only show how the case is read: free, no model call)
 *   node generator/generate-test.mts --all [same flags]   (every case in generator/test-cases/ that has no output yet)
 * Stages: parse the case → ground UI locators on the live page → ask Claude (headless, no tools) for a spec
 * → static guards → tsc / eslint / run → at most N guarded repair rounds → report.
 * The generated spec is a draft for human review; it lives outside the main suite (generator/generated/).
 */
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, selectors } from '@playwright/test'

export type CaseType = 'UI' | 'API'
export type TestCase = { type: CaseType; title: string; pages: string[]; loggedIn: boolean; steps: string[]; expected: string[] }
type Generation = {
    code: string
    assumptions: string[]
    needs_page_object_changes: string[]
    expectation_conflict: string
    unverifiable_steps: string[]
}
type Check = { name: string; ok: boolean; output: string }

const ROOT = resolve(import.meta.dirname, '..')
const GENERATED_DIR = join(ROOT, 'generator', 'generated')
const EXAMPLES_DIR = join(ROOT, 'generator', 'examples') // one folder per case: testcase.md, raw.spec.ts, run.md

const SCHEMA = {
    type: 'object',
    properties: {
        code: { type: 'string', description: 'The complete spec file.' },
        assumptions: { type: 'array', items: { type: 'string' } },
        needs_page_object_changes: { type: 'array', items: { type: 'string' } },
        expectation_conflict: { type: 'string' },
        unverifiable_steps: { type: 'array', items: { type: 'string' } },
    },
    required: ['code', 'assumptions', 'needs_page_object_changes', 'expectation_conflict', 'unverifiable_steps'],
    additionalProperties: false,
}

const SYSTEM_PROMPT = `You write ONE Playwright + TypeScript spec file for an existing repository, from a plain-text test case.
You cannot run anything; you only see the sources in the prompt. Rules:
1. Import { test, expect } from '@fixtures/ui' (UI cases) or '@fixtures/api' (API cases). For a test that must start logged out use: import { loggedOut } from '@fixtures/ui' and test.use(loggedOut).
2. Use ONLY fixtures, Page Object members, helpers and test-data exports that appear in the provided sources. Never invent a member and never write raw locators in the spec (no page.locator / page.getBy*).
3. If a needed Page Object member does not exist: still write the test using the name and signature you would add (follow the existing naming), and describe each missing member in needs_page_object_changes as "<file>: <signature> — <locator or action, taken from the LIVE ELEMENTS list when present>". Do not work around it with a raw locator.
4. Assert EVERY item of "Expected" with an exact value (reuse test-data messages when one matches, otherwise the literal from the case). Web-first assertions only. Forbidden: waitForTimeout, networkidle, force: true, toBeTruthy/toBeFalsy/toBeDefined/not.toBeNull, test.skip/fixme/fail, hardcoded URLs or credentials (use fixtures and test-data).
5. One test = one behaviour; title "<Area>: <behaviour>". Use expect.soft only for independent value checks nothing later depends on.
6. API cases: create data only through the bookingApi / createdBooking fixtures (they clean up); assert status AND body where the API defines a body.
7. First line of the file: "// Generated from <case path> — draft, review it before use".
8. Do not invent application behaviour. Ambiguity or a choice you made → assumptions. If the LIVE ELEMENTS list contradicts the Expected result (no such element, different text), say so in expectation_conflict (empty string otherwise) instead of changing the expectation. Steps that need a visual judgement → unverifiable_steps.
Return only the structured result.`

// ---------- stage 1: parse and validate the test case ----------
export function parseTestCase(text: string): TestCase {
    const lines = text.split(/\r?\n/)
    const meta: Record<string, string> = {}
    const steps: string[] = []
    const expected: string[] = []
    let section: 'meta' | 'steps' | 'expected' = 'meta'
    for (const raw of lines) {
        const line = raw.trim()
        if (!line) continue
        if (/^steps:?$/i.test(line)) { section = 'steps'; continue }
        if (/^expected( result)?:/i.test(line)) {
            section = 'expected'
            const rest = line.replace(/^expected( result)?:\s*/i, '')
            if (rest) expected.push(rest)
            continue
        }
        if (section === 'meta') {
            const m = /^([A-Za-z ]+):\s*(.*)$/.exec(line)
            if (m) meta[m[1].trim().toLowerCase()] = m[2].trim()
        } else if (section === 'steps') {
            if (!/^\d+[.)]\s/.test(line)) throw new Error(`Every line under "Steps:" must be a numbered step, got: "${line}"`)
            steps.push(line.replace(/^\d+[.)]\s*/, ''))
        } else {
            const item = line.replace(/^[-*]\s*/, '')
            // Review notes would silently become checks the test has to make.
            if (/^\W*(source|priority|suggestion|advice|note)\b[^:]*:/i.test(item)) throw new Error(`Review notes go above "Steps:", not under "Expected:": "${line}"`)
            expected.push(item)
        }
    }
    const type = (meta.type ?? '').toUpperCase()
    if (type !== 'UI' && type !== 'API') throw new Error('Test case needs "Type: UI" or "Type: API"')
    if (!meta.title) throw new Error('Test case needs "Title: ..."')
    if (steps.length === 0) throw new Error('Test case needs a "Steps:" list')
    if (expected.length === 0) throw new Error('Test case needs "Expected: ..."')
    const visual = /\b(looks?|visually|screenshot|pixel|aesthetic|beautiful|nice)\b/i
    if ([...steps, ...expected].some((s) => visual.test(s))) {
        throw new Error('Visual judgement cannot be automated — state a DOM or data check instead (exact text, count, state)')
    }
    return {
        type,
        title: meta.title,
        pages: (meta.pages ?? '').split(',').map((p) => p.trim()).filter(Boolean),
        loggedIn: (meta.session ?? 'logged-in').toLowerCase() !== 'logged-out',
        steps,
        expected,
    }
}

export function vagueWarnings(tc: TestCase): string[] {
    const vague = /\b(correct(ly)?|proper(ly)?|appropriate(ly)?|as expected|works?)\b/i
    return tc.expected.filter((e) => vague.test(e)).map((e) => `Vague expectation, give an exact text/value: "${e}"`)
}

// ---------- stage 2: ground UI locators on the live page ----------
async function groundPages(tc: TestCase): Promise<string> {
    if (tc.type !== 'UI' || tc.pages.length === 0) return ''
    selectors.setTestIdAttribute('data-test')
    const browser = await chromium.launch()
    try {
        const context = await browser.newContext({ baseURL: requireEnv('UI_BASE_URL') })
        const page = await context.newPage()
        if (tc.loggedIn) {
            await page.goto('/') // tooling outside the suite (kept apart from test-data/routes.ts on purpose: no TS import here)
            await page.getByTestId('username').fill(requireEnv('SAUCE_USERNAME'))
            await page.getByTestId('password').fill(requireEnv('SAUCE_PASSWORD'))
            await page.getByTestId('login-button').click()
            await page.waitForURL('**/inventory.html')
        }
        const blocks: string[] = []
        for (const path of tc.pages) {
            await page.goto(path)
            // Tooling, not a test: enumerating every data-test attribute has no role-based equivalent.
            await page.locator('[data-test]').first().waitFor()
            const rows = await page.evaluate(() => {
                const seen = new Map<string, { tag: string; role: string; label: string; text: string; count: number }>()
                for (const el of document.querySelectorAll('[data-test]')) {
                    const id = el.getAttribute('data-test') ?? ''
                    const known = seen.get(id)
                    if (known) { known.count += 1; continue }
                    seen.set(id, {
                        tag: el.tagName.toLowerCase(),
                        role: el.getAttribute('role') ?? '',
                        label: el.getAttribute('aria-label') ?? el.getAttribute('placeholder') ?? '',
                        text: (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 50),
                        count: 1,
                    })
                }
                return [...seen].map(([id, v]) => ({ id, ...v }))
            })
            const lines = rows.slice(0, 80).map((r) => `  data-test="${r.id}" <${r.tag}>${r.role ? ` role=${r.role}` : ''}${r.label ? ` label="${r.label}"` : ''}${r.text ? ` text="${r.text}"` : ''}${r.count > 1 ? ` ×${r.count}` : ''}`)
            blocks.push(`${path} (${tc.loggedIn ? 'logged in' : 'logged out'}, default state):\n${lines.join('\n')}`)
        }
        return blocks.join('\n\n')
    } finally {
        await browser.close()
    }
}

// ---------- stage 3: build the prompt and call Claude ----------
function requireEnv(name: string): string {
    const value = process.env[name]
    if (!value) throw new Error(`Missing env var ${name} — copy .env.example to .env`)
    return value
}

function source(path: string): string {
    return `--- ${path}\n${readFileSync(join(ROOT, path), 'utf8').trim()}`
}

function listTs(dir: string): string[] {
    return readdirSync(join(ROOT, dir), { withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.ts'))
        .map((e) => `${dir}/${e.name}`)
}

function buildContext(tc: TestCase): string {
    const files = tc.type === 'UI'
        ? [...listTs('pages'), ...listTs('pages/components'), 'fixtures/ui.ts', 'test-data/users.ts', 'test-data/products.ts', 'test-data/checkout.ts', 'test-data/messages.ts', 'test-data/money.ts', 'test-data/routes.ts', 'tests/ui/cart.spec.ts']
        : ['fixtures/api.ts', 'fixtures/BookingApi.ts', 'test-data/bookings.ts', 'test-data/routes.ts', 'tests/api/booking-crud.spec.ts']
    return ['CLAUDE.md', '.claude/rules/selectors.md', '.claude/rules/clean-code.md', ...files].map(source).join('\n\n')
}

function buildPrompt(tc: TestCase, casePath: string, grounding: string, extra = ''): string {
    const caseText = [`Case file: ${casePath}`, `Type: ${tc.type}`, `Title: ${tc.title}`, `Steps:`, ...tc.steps.map((s, i) => `${i + 1}. ${s}`), `Expected:`, ...tc.expected.map((e) => `- ${e}`)].join('\n')
    return [
        '# TEST CASE', caseText,
        '# REPOSITORY SOURCES (the only code you may rely on)', buildContext(tc),
        grounding ? `# LIVE ELEMENTS (observed on the running app just now)\n${grounding}` : '',
        extra,
    ].filter(Boolean).join('\n\n')
}

function askClaude(prompt: string, model: string | undefined): { gen: Generation; cost: number } {
    const dir = mkdtempSync(join(tmpdir(), 'gen-'))
    const args = ['-p', prompt, '--tools', '', '--system-prompt', SYSTEM_PROMPT, '--output-format', 'json', '--json-schema', JSON.stringify(SCHEMA), '--no-session-persistence']
    if (model) args.push('--model', model)
    // Run from an empty directory so no project memory or hooks are loaded: everything the model sees is in the prompt.
    const res = spawnSync('claude', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 600_000, maxBuffer: 50 * 1024 * 1024 })
    if (res.error) {
        const missing = (res.error as NodeJS.ErrnoException).code === 'ENOENT'
        throw new Error(missing ? 'The `claude` CLI was not found on PATH' : `claude failed to run: ${res.error.message}`)
    }
    let out: { is_error?: boolean; subtype?: string; errors?: string[]; result?: string; structured_output?: Generation | null; total_cost_usd?: number }
    try { out = JSON.parse(res.stdout) } catch { throw new Error(`claude did not return JSON (exit ${res.status}): ${(res.stderr || res.stdout).slice(0, 300)}`) }
    if (out.is_error) throw new Error(`claude reported an error: ${(out.result || out.errors?.join('; ') || out.subtype || 'no details').slice(0, 300)} (cost $${(out.total_cost_usd ?? 0).toFixed(2)})`)
    if (!out.structured_output?.code) throw new Error('claude returned no structured result (empty or non-conforming answer)')
    return { gen: out.structured_output, cost: out.total_cost_usd ?? 0 }
}

// ---------- stage 4: guards ----------
const WEAK = /\.(toBeTruthy|toBeFalsy|toBeDefined)\(|\.not\.toBeNull\(/
const FORBIDDEN: [RegExp, string][] = [
    [WEAK, 'weak matcher (toBeTruthy/toBeFalsy/toBeDefined/not.toBeNull) proves almost nothing'],
    [/\btest\.(skip|fixme|fail|only)\(/, 'test.skip/fixme/fail/only is not allowed in a generated draft'],
    [/waitForTimeout|networkidle|force:\s*true/, 'waitForTimeout / networkidle / force: true'],
    [/https?:\/\//, 'hardcoded URL (the only allowed one is in the header comment path, which has none)'],
    [/\bpage\.(locator|getBy\w+)\(/, 'raw locator in the spec — it belongs in a Page Object'],
]
export const countAsserts = (code: string): number => (code.match(/\bexpect(\.soft)?\(/g) ?? []).length
export const countTests = (code: string): number => (code.match(/^\s*test\(/gm) ?? []).length

export function guardViolations(code: string): string[] {
    const found = FORBIDDEN.filter(([re]) => re.test(code)).map(([, why]) => why)
    if (!/^\/\/ Generated from /.test(code)) found.push('missing the "// Generated from …" header')
    if (countAsserts(code) === 0) found.push('no assertions at all')
    return found
}

export function repairViolations(before: string, after: string): string[] {
    const found: string[] = []
    if (countAsserts(after) < countAsserts(before)) found.push(`repair removed assertions (${countAsserts(before)} → ${countAsserts(after)})`)
    if (countTests(after) < countTests(before)) found.push(`repair removed tests (${countTests(before)} → ${countTests(after)})`)
    return [...found, ...guardViolations(after)]
}

// ---------- stage 5: tsc / eslint / run ----------
function sh(cmd: string, args: string[]): { ok: boolean; output: string } {
    const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', timeout: 300_000, maxBuffer: 50 * 1024 * 1024 })
    return { ok: r.status === 0, output: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() }
}

function runChecks(file: string, tc: TestCase, run: boolean): Check[] {
    const rel = relative(ROOT, file)
    const tsc = sh('npx', ['tsc', '--noEmit'])
    const mine = tsc.output.split('\n').filter((l) => l.includes(rel)).join('\n')
    const checks: Check[] = [{ name: 'tsc', ok: !mine, output: mine }]
    const lint = sh('npx', ['eslint', '--no-color', rel])
    checks.push({ name: 'eslint', ok: lint.ok, output: lint.output })
    if (run && checks.every((c) => c.ok)) {
        const project = tc.type === 'UI' ? 'generated-ui' : 'generated-api'
        const t = sh('npx', ['playwright', 'test', '-c', 'generator/playwright.config.ts', `--project=${project}`, '--reporter=line', rel])
        checks.push({ name: 'playwright', ok: t.ok, output: t.output })
    }
    return checks
}

const failures = (checks: Check[]): string => checks.filter((c) => !c.ok).map((c) => `[${c.name}]\n${c.output}`).join('\n\n')

// ---------- main ----------
function arg(argv: string[], flag: string): string | undefined {
    const i = argv.indexOf(flag)
    return i >= 0 ? argv[i + 1] : undefined
}

type Options = { force: boolean; maxRepair: number; model: string | undefined; run: boolean; ground: boolean }

const USAGE = 'Usage: node generator/generate-test.mts <test-case.md> [--check] | --all  [--force] [--repair N] [--model M] [--no-ground] [--no-run]'

function slugOf(casePath: string): string {
    return basename(casePath, '.md').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'case'
}

function outputFile(casePath: string, tc: TestCase): string {
    return join(GENERATED_DIR, `${slugOf(casePath)}.${tc.type.toLowerCase()}.spec.ts`)
}

type RunInfo = { status: string; calls: number; cost: number; repairs: number; maxRepair: number; checks: Check[]; failure: string; gen: Generation; outputRel: string; caseDirRel: string; title: string }

const clean = (text: string): string => text.split(ROOT).join('.').split(homedir()).join('~') // no local paths in committed reports

function writeRunReport(caseDir: string, r: RunInfo): void {
    const list = (items: string[]) => (items.length ? items.map((i) => `- ${i}`).join('\n') : '_none_')
    const text = [
        `# Run: ${r.title}`,
        `- Case: \`${r.caseDirRel}/testcase.md\``,
        `- When: ${new Date().toISOString()}`,
        `- Result: **${r.status}**`,
        `- Model calls: ${r.calls} · cost: $${r.cost.toFixed(2)} · repair rounds: ${r.repairs}/${r.maxRepair}`,
        `- Output: \`${r.outputRel}\` (the first, untouched model answer is \`raw.spec.ts\` next to this file)`,
        '', '## Checks of the last attempt',
        r.checks.length ? r.checks.map((c) => `- ${c.ok ? '✓' : '✗'} ${c.name}`).join('\n') : '_not run (a guard stopped it, or the test is blocked)_',
        ...(r.failure ? ['', '## Failure output', '```', clean(r.failure).slice(0, 2500), '```'] : []),
        '', '## Needs Page Object changes', list(r.gen.needs_page_object_changes),
        '', '## Expectation conflict reported by the model', r.gen.expectation_conflict || '_none_',
        '', '## Assumptions', list(r.gen.assumptions),
        '', '## Not verifiable by DOM or data', list(r.gen.unverifiable_steps),
        '', '_Written by the generator. What was fixed by hand, and why, goes into `notes.md` (and `manual-changes.diff`)._',
    ].join('\n')
    writeFileSync(join(caseDir, 'run.md'), `${text}\n`)
}

async function runCase(casePath: string, o: Options): Promise<number> {
    const { force, maxRepair, model, run } = o
    const rel = relative(ROOT, resolve(casePath))
    const caseRel = rel.startsWith('..') ? basename(casePath) : rel // never record a path outside the repository
    const tc = parseTestCase(readFileSync(resolve(casePath), 'utf8'))
    for (const w of vagueWarnings(tc)) console.warn(`warning: ${w}`)
    const file = outputFile(casePath, tc)
    if (existsSync(file) && !force) { console.error(`${relative(ROOT, file)} already exists — use --force to overwrite`); return 2 }

    const caseDir = join(EXAMPLES_DIR, slugOf(casePath))
    mkdirSync(caseDir, { recursive: true })
    const caseCopy = join(caseDir, 'testcase.md')
    if (resolve(casePath) !== caseCopy) {
        if (existsSync(caseCopy)) copyFileSync(caseCopy, `${caseCopy}.bak`) // --force: keep the wording the previous run used
        copyFileSync(resolve(casePath), caseCopy)
    }

    let grounding = ''
    if (o.ground) {
        try { grounding = await groundPages(tc) } catch (e) { console.warn(`warning: grounding skipped (${(e as Error).message})`) }
    }

    let { gen, cost } = askClaude(buildPrompt(tc, caseRel, grounding), model)
    const rawFile = join(caseDir, 'raw.spec.ts')
    if (existsSync(rawFile)) copyFileSync(rawFile, `${rawFile}.bak`) // --force: keep the previous raw answer too
    writeFileSync(rawFile, gen.code.endsWith('\n') ? gen.code : `${gen.code}\n`)
    let calls = 1
    let lastChecks: Check[] = []
    const finish = (code: number, status: string, failure = ''): number => {
        writeRunReport(caseDir, { status, calls, cost, repairs, maxRepair, checks: lastChecks, failure, gen, outputRel: relative(ROOT, file), caseDirRel: relative(ROOT, caseDir), title: tc.title })
        console.log(`run report: ${relative(ROOT, join(caseDir, 'run.md'))}`)
        return code
    }
    if (existsSync(file)) copyFileSync(file, `${file}.bak`) // --force: keep the previous (possibly reviewed) version
    let violations = guardViolations(gen.code)
    mkdirSync(GENERATED_DIR, { recursive: true })
    writeFileSync(file, gen.code.endsWith('\n') ? gen.code : `${gen.code}\n`)
    console.log(`generated ${relative(ROOT, file)} (cost $${cost.toFixed(2)})`)

    let repairs = 0
    const report = (checks: Check[]) => {
        for (const c of checks) console.log(`  ${c.ok ? '✓' : '✗'} ${c.name}`)
    }
    for (;;) {
        if (gen.needs_page_object_changes.length > 0) {
            console.log('\nBLOCKED — the test needs Page Object changes that do not exist yet (not repaired automatically):')
            for (const n of gen.needs_page_object_changes) console.log(`  - ${n}`)
            summary(gen)
            return finish(3, 'blocked — needs Page Object changes')
        }
        if (violations.length > 0) console.log(`  ✗ guards: ${violations.join('; ')}`)
        const checks = violations.length > 0 ? [] : runChecks(file, tc, run)
        lastChecks = checks
        report(checks)
        const bad = violations.length > 0 ? violations.join('\n') : failures(checks)
        if (!bad) { summary(gen); return finish(0, 'ok') }
        if (gen.expectation_conflict) {
            console.log(`\nSTOP — the model reports the app contradicts the expected result: ${gen.expectation_conflict}`)
            console.log(bad.slice(0, 1500))
            summary(gen)
            return finish(1, 'stopped — the model reports that the app contradicts the expected result', bad)
        }
        if (repairs >= maxRepair) {
            console.log(`\nFAILED after ${repairs} repair round(s) — fix by hand:\n${bad.slice(0, 2000)}`)
            summary(gen)
            return finish(1, `failed after ${repairs} repair round(s)`, bad)
        }
        repairs += 1
        console.log(`  repair round ${repairs}/${maxRepair}…`)
        const extra = `# PREVIOUS ATTEMPT\n\`\`\`ts\n${gen.code}\n\`\`\`\n\n# FAILURE OUTPUT\n${bad.slice(0, 4000)}\n\nFix the failure. Keep every assertion and every test: never weaken, remove, skip or loosen one. If the failure means the app behaves differently from the Expected result, do not change the expectation — report it in expectation_conflict.`
        const next = askClaude(buildPrompt(tc, caseRel, grounding, extra), model)
        cost += next.cost
        calls += 1
        const bad2 = repairViolations(gen.code, next.gen.code)
        if (bad2.length > 0) {
            console.log(`\nREPAIR REJECTED by guards: ${bad2.join('; ')}\nThe previous attempt stays on disk: ${relative(ROOT, file)}`)
            summary(gen)
            return finish(1, `repair rejected by guards: ${bad2.join('; ')}`, bad)
        }
        gen = next.gen
        violations = []
        writeFileSync(file, gen.code.endsWith('\n') ? gen.code : `${gen.code}\n`)
    }
}

function summary(gen: Generation): void {
    if (gen.assumptions.length) console.log(`\nassumptions:\n${gen.assumptions.map((a) => `  - ${a}`).join('\n')}`)
    if (gen.unverifiable_steps.length) console.log(`\nnot verifiable by DOM/data:\n${gen.unverifiable_steps.map((a) => `  - ${a}`).join('\n')}`)
}

async function runAll(o: Options): Promise<number> {
    const dir = join(ROOT, 'generator', 'test-cases')
    const cases = readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => join(dir, f))
    const rows: { name: string; status: string }[] = []
    const todo: string[] = []
    for (const c of cases) {
        const name = basename(c)
        try {
            const tc = parseTestCase(readFileSync(c, 'utf8'))
            if (existsSync(outputFile(c, tc)) && !o.force) rows.push({ name, status: 'skipped (output exists; use --force to redo)' })
            else todo.push(c)
        } catch (e) { rows.push({ name, status: `error: ${(e as Error).message}` }) }
    }
    console.log(`${cases.length} case(s): ${todo.length} to generate, ${cases.length - todo.length} skipped or invalid (each generation is a paid model call)`)
    const verdict: Record<number, string> = { 0: 'ok', 1: 'failed', 2: 'error', 3: 'blocked (needs Page Object changes)' }
    for (const c of todo) {
        console.log(`\n=== ${basename(c)}`)
        let code: number
        try { code = await runCase(c, o) } catch (e) { console.error(`error: ${(e as Error).message}`); code = 2 }
        rows.push({ name: basename(c), status: verdict[code] ?? `exit ${code}` })
    }
    console.log('\n=== summary')
    for (const r of rows) console.log(`  ${r.status.startsWith('ok') ? '✓' : r.status.startsWith('skipped') ? '-' : '✗'} ${r.name} — ${r.status}`)
    return rows.every((r) => r.status === 'ok' || r.status.startsWith('skipped')) ? 0 : 1
}

async function main(argv: string[]): Promise<number> {
    const casePath = argv.find((a) => !a.startsWith('--') && a.endsWith('.md'))
    const all = argv.includes('--all')
    if (all === Boolean(casePath)) { console.error(USAGE); return 2 } // exactly one of: a case file, --all
    if (argv.includes('--check')) {
        if (!casePath) { console.error('--check needs one test case file'); return 2 }
        const tc = parseTestCase(readFileSync(resolve(casePath), 'utf8'))
        for (const w of vagueWarnings(tc)) console.warn(`warning: ${w}`)
        console.log(JSON.stringify(tc, null, 2))
        return 0
    }
    if (existsSync(join(ROOT, '.env'))) process.loadEnvFile(join(ROOT, '.env'))
    const maxRepair = Number(arg(argv, '--repair') ?? '1')
    if (!Number.isInteger(maxRepair) || maxRepair < 0) { console.error('--repair needs a whole number >= 0'); return 2 }
    const options: Options = { force: argv.includes('--force'), maxRepair, model: arg(argv, '--model'), run: !argv.includes('--no-run'), ground: !argv.includes('--no-ground') }
    return all ? runAll(options) : runCase(casePath as string, options)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main(process.argv.slice(2)).then((code) => process.exit(code), (e: Error) => { console.error(`error: ${e.message}`); process.exit(2) })
}
