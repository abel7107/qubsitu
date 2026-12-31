import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Only integration tests, which require a real PostgreSQL test database.
    include: ['src/**/*.integration.test.ts'],
    setupFiles: ['./src/test/integrationSetup.ts'],
  },
})
