import tseslint from 'typescript-eslint'
import playwright from 'eslint-plugin-playwright'

export default tseslint.config(
    { ignores: ['node_modules', 'playwright-report', 'test-results', '.auth'] },
    ...tseslint.configs.recommended,
    {
        // `const { omitted: _, ...rest } = obj` is the idiomatic way to drop a field.
        rules: { '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }] },
    },
    {
        files: ['tests/**/*.ts', 'generator/generated/**/*.ts'],
        ...playwright.configs['flat/recommended'],
        rules: {
            ...playwright.configs['flat/recommended'].rules,
            'playwright/no-wait-for-timeout': 'error',
            'playwright/no-networkidle': 'error',
            'playwright/no-force-option': 'error',
            'playwright/prefer-web-first-assertions': 'error',
            'playwright/no-focused-test': 'error',
        },
    },
)
