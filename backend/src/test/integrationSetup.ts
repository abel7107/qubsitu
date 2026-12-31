// Integration test setup.
// Guards against accidentally running integration tests against the development
// or production database. Integration tests must exclusively use qubsitu_test.

const EXPECTED_TEST_DATABASE = 'qubsitu_test'

function testDatabaseName(databaseUrl: string): string {
  try {
    return new URL(databaseUrl).pathname.replace(/^\//, '')
  } catch {
    return ''
  }
}

function assertTestDatabase(): void {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error(
      'Integration tests require DATABASE_URL to be set. Set it to the qubsitu_test database.',
    )
  }
  const databaseName = testDatabaseName(databaseUrl)
  if (databaseName !== EXPECTED_TEST_DATABASE) {
    throw new Error(
      `Integration tests must run against the '${EXPECTED_TEST_DATABASE}' database, but ` +
        `DATABASE_URL points to '${databaseName || '(none)'}`.concat(
          '. Refusing to connect to a development or production database.',
        ),
    )
  }
}

assertTestDatabase()
