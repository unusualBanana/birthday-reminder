import { loadEnvironmentVariables } from '@/infrastructure/config/environment';

// Global test setup
beforeAll(() => {
  // Set environment to test mode
  // biome-ignore lint/complexity/useLiteralKeys: NODE_ENV is a standard environment variable
  process.env['NODE_ENV'] = 'test';

  // Set timezone to UTC for consistent testing
  process.env.TZ = 'UTC';

  // Load test environment variables
  loadEnvironmentVariables();
});

beforeEach(() => {
  // Reset any global state before each test
  jest.clearAllMocks();
});

afterEach(() => {
  // Clean up after each test
  jest.restoreAllMocks();
});

// Mock console methods to reduce noise in tests unless explicitly needed
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};
