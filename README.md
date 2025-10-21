# Birthday Reminder Application

A serverless birthday reminder application built with Node.js and TypeScript. The application sends personalized birthday messages to users at 9:00 AM in their local timezone.

## Features

- User management with CRUD operations
- Timezone-aware birthday scheduling
- Webhook delivery for birthday messages
- Event-driven architecture
- File-based storage for development
- Comprehensive test coverage

## Technology Stack

- Node.js 18+
- TypeScript
- Domain-driven design architecture
- Jest for testing
- Biome for code quality
- Date-fns for date handling
- Zod for data validation

## Installation

```bash
npm install
```

## Development

Start the development server:

```bash
npm run dev:file
```

## Testing

Run all tests:

```bash
npm test
```

Run tests with coverage:

```bash
npm run test:coverage
```

Run specific test suites:

```bash
npm run test:domain
npm run test:application
npm run test:infrastructure
```

## Code Quality

Check code formatting and linting:

```bash
npm run check
```

Fix formatting issues:

```bash
npm run format
```

Fix linting issues:

```bash
npm run lint:fix
```

## Project Structure

```
src/
├── domain/              # Domain entities and schemas
├── application/         # Application services and interfaces
├── infrastructure/      # Infrastructure implementations
└── presentation/        # API handlers and lambda functions

tests/
├── domain/             # Domain layer tests
├── application/        # Application layer tests
└── infrastructure/     # Infrastructure layer tests
```

## API Endpoints

- POST /users - Create a new user
- GET /users/{id} - Get user by ID
- PUT /users/{id} - Update user
- DELETE /users/{id} - Delete user
- POST /scheduler/process - Process birthday reminders

## Architecture

The application follows domain-driven design principles with clear separation between layers:

- Domain layer contains business entities and rules
- Application layer contains use cases and services
- Infrastructure layer contains external dependencies
- Presentation layer contains API handlers

## Configuration

The application uses environment variables for configuration. Create a .env file based on your requirements.
