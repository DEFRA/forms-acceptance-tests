import neostandard from 'neostandard'
import importX from 'eslint-plugin-import-x'
import prettierPlugin from 'eslint-plugin-prettier'
import prettierConfig from 'eslint-config-prettier'
import tsParser from '@typescript-eslint/parser'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import globals from 'globals'
import playwright from 'eslint-plugin-playwright'

// Playwright's recommended rules, all as warnings for now. Raise a rule to an
// error once the suite has no warnings for it
const playwrightRecommended = playwright.configs['flat/recommended']
const playwrightErrors = Object.fromEntries(
  Object.keys(playwrightRecommended.rules).map((rule) => [rule, 'error'])
)

export default [
  {
    ignores: [
      'playwright-report/**',
      'test-results/**',
      'docker/**',
      'allure-results/**',
      'allure-report/**',
      '.prettierrc.js'
    ]
  },
  ...neostandard({ noStyle: true }),
  {
    plugins: { 'import-x': importX },
    rules: {
      'import-x/export': 'error',
      'import-x/first': 'error',
      'import-x/no-absolute-path': 'error',
      'import-x/no-duplicates': 'error',
      'import-x/no-named-default': 'error',
      'import-x/no-webpack-loader-syntax': 'error'
    }
  },
  {
    plugins: { prettier: prettierPlugin },
    languageOptions: {
      ecmaVersion: 'latest',
      globals: {
        ...globals.node
      }
    },
    rules: {
      'prettier/prettier': 'error',
      'no-console': 'error'
    }
  },
  {
    files: ['**/*.ts'],
    plugins: { '@typescript-eslint': tsPlugin },
    languageOptions: {
      parser: tsParser
    },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      // TypeScript reports undefined names itself, and knows the DOM types
      // used inside page.evaluate(), so no-undef only adds false errors
      'no-undef': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
      ]
    }
  },
  {
    ...playwrightRecommended,
    files: ['tests/**/*.ts', 'pages/**/*.ts', '*.ts'],
    rules: {
      ...playwrightErrors,
      // Reports this.pageHeadingInput.fill() and the like as page methods
      'playwright/prefer-locator': 'off',
      // Helpers named like these assert, so a test that calls one has a check
      'playwright/expect-expect': [
        'error',
        {
          assertFunctionPatterns: [
            '^verify',
            '^assert',
            '^check',
            'AndExpect',
            '^expect[A-Z]',
            '^runAccessibilityCheck$',
            '^addPaymentQuestion$',
            '^downloadFileFromDesigner$'
          ]
        }
      ]
    }
  },
  prettierConfig
]
