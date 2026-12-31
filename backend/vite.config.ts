import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Integration tests (*.integration.test.ts) require a real PostgreSQL test
    // database and are intentionally excluded from ordinary test execution.
    exclude: ['src/**/*.integration.test.ts'],
    setupFiles: ['./src/test/setup.ts'],
  },
})
