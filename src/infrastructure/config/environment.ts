/**
 * Environment variable loading and validation
 * Handles dotenv configuration and provides type-safe environment access
 */
import { config as dotenvConfig } from 'dotenv';
import { z } from 'zod';

/**
 * Load environment variables from .env files
 * Call this before accessing any environment variables
 */
export function loadEnvironmentVariables(): void {
  // Load base .env file first
  dotenvConfig({ path: '.env' });

  // Load environment-specific .env file if it exists
  // biome-ignore lint/complexity/useLiteralKeys: NODE_ENV is a standard environment variable
  const nodeEnv = process.env['NODE_ENV'] || 'development';
  if (nodeEnv === 'test') {
    dotenvConfig({ path: '.env.test', override: true });
  } else if (nodeEnv === 'production') {
    dotenvConfig({ path: '.env.production', override: true });
  }
}

/**
 * Environment variable schema for validation
 */
const EnvironmentSchema = z.object({
  // Basic environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),

  // Infrastructure
  INFRASTRUCTURE_TYPE: z.enum(['file-based', 'aws', 'memory']).default('file-based'),

  // Storage
  DATA_PATH: z.string().default('./data/development'),
  TEST_DATA_PATH: z.string().default('./data/test'),

  // Webhook
  WEBHOOK_URL: z.string().url().default('https://example.com/webhook'),
  WEBHOOK_TIMEOUT: z.coerce.number().default(10000),

  // Application
  DEFAULT_TIMEZONE: z.string().default('UTC'),

  // AWS (optional, for future use)
  AWS_REGION: z.string().optional(),
  AWS_PROFILE: z.string().optional(),

  // DynamoDB (optional, for AWS infrastructure)
  DYNAMODB_TABLE_USERS: z.string().optional(),
  DYNAMODB_TABLE_MESSAGES: z.string().optional(),

  // SQS (optional, for AWS infrastructure)
  SQS_QUEUE_URL: z.string().url().optional(),
});

export type EnvironmentVariables = z.infer<typeof EnvironmentSchema>;

/**
 * Validate and parse environment variables
 * Throws error if validation fails
 */
export function validateEnvironmentVariables(): EnvironmentVariables {
  try {
    return EnvironmentSchema.parse(process.env);
  } catch (error) {
    console.error('Environment validation failed:', error);
    throw new Error('Invalid environment configuration. Check your .env file.');
  }
}

/**
 * Get validated environment variables
 * Automatically loads and validates on first call
 */
let cachedEnv: EnvironmentVariables | null = null;

export function getEnvironmentVariables(): EnvironmentVariables {
  if (!cachedEnv) {
    loadEnvironmentVariables();
    cachedEnv = validateEnvironmentVariables();
  }
  return cachedEnv;
}

/**
 * Reset cached environment (useful for testing)
 */
export function resetEnvironmentCache(): void {
  cachedEnv = null;
}
