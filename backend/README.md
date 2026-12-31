# Qubsitu Backend

Backend foundation for the Qubsitu Cooperative Inventory Management System.

## Prerequisites

- Node.js 20+
- PostgreSQL 14+
- npm

## Installation

```bash
cd backend
npm install
```

## Environment configuration

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Required variables:

- `NODE_ENV` - development, production, or test
- `PORT` - server port (default 3001)
- `API_PREFIX` - API prefix (default /api)
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - JWT signing secret
- `JWT_EXPIRES_IN` - JWT expiry (default 24h)
- `JWT_ISSUER` - JWT issuer (default qubsitu)
- `JWT_AUDIENCE` - JWT audience (default qubsitu-frontend)
- `BCRYPT_SALT_ROUNDS` - bcrypt salt rounds (default 10, must be 4-31)
- `CORS_ORIGIN` - allowed frontend origin

## Initial Manager Bootstrap

The system requires an initial Manager account before any employee accounts can be created through the API. There is no public HTTP endpoint for Manager creation. Use the CLI bootstrap command:

```bash
npm run bootstrap
```

Required bootstrap environment variables (set in `.env` before running):

- `BOOTSTRAP_EMAIL` - email address for the initial Manager
- `BOOTSTRAP_PASSWORD` - password for the initial Manager (min 8 characters)
- `BOOTSTRAP_EMPLOYEE_NUMBER` - employee number for the initial Manager
- `BOOTSTRAP_FULL_NAME` - full name for the initial Manager

The bootstrap:

- Creates the Employee and linked User account atomically in a single transaction.
- Assigns the `MANAGER` role explicitly.
- Hashes the password using the configured `BCRYPT_SALT_ROUNDS`.
- Refuses to run if a Manager account already exists.
- Uses a database row lock on `SystemHealth` to prevent concurrent bootstrap attempts from creating duplicate Managers.
- Never prints credentials or password hashes.

## PostgreSQL setup

Create the database and user manually before running migrations:

```sql
CREATE USER qubsitu WITH PASSWORD 'qubsitu';
CREATE DATABASE qubsitu_dev OWNER qubsitu;
GRANT ALL PRIVILEGES ON SCHEMA public TO qubsitu;
```

## Prisma setup

```bash
npm run prisma:generate
npm run prisma:migrate
```

## Development commands

```bash
npm run dev          # Start dev server with watch
npm run build        # Compile TypeScript
npm run start        # Run production build
npm run typecheck    # Type check
npm run lint         # Lint
npm test             # Run tests
```

## Testing

```bash
npm test
```

## Production build and startup

```bash
npm run build
npm run start
```
