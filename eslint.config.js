import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  // src/reactbits is third-party source, kept as published.
  { ignores: ['dist', 'node_modules', 'src/reactbits', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      // TanStack Virtual returns functions the compiler cannot memoise; expected.
      'react-hooks/incompatible-library': 'off',
    },
  },
)
