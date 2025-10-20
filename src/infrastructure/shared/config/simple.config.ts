/**
 * Simplified environment configuration
 * Single source of truth for all settings
 * Now uses the centralized environment loading system
 */
import { getEnvironmentVariables } from '../../config/environment';

export interface EnvironmentConfig {
  // Storage
  dataPath: string;

  // Webhook
  webhookUrl: string;
  webhookTimeout: number;

  // Application
  defaultTimezone: string;
  supportedTimezones: string[];

  // Environment
  nodeEnv: 'development' | 'production' | 'test';
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export function loadEnvironmentConfig(): EnvironmentConfig {
  // Load and validate environment variables using the centralized system
  const env = getEnvironmentVariables();

  return {
    // Storage - use test path for test environment, otherwise use configured path
    dataPath: env.NODE_ENV === 'test' ? env.TEST_DATA_PATH : env.DATA_PATH,

    // Webhook configuration
    webhookUrl: env.WEBHOOK_URL,
    webhookTimeout: env.WEBHOOK_TIMEOUT,

    // Application settings
    defaultTimezone: env.DEFAULT_TIMEZONE,
    supportedTimezones: [
      'UTC',
      'America/New_York',
      'America/Los_Angeles',
      'Europe/London',
      'Europe/Paris',
      'Asia/Tokyo',
      'Asia/Shanghai',
      'Australia/Sydney',
      'Asia/Kolkata',
      'America/Sao_Paulo',
    ],

    // Environment
    nodeEnv: env.NODE_ENV,
    logLevel: env.LOG_LEVEL,
  };
}

// Export singleton instance
export const config = loadEnvironmentConfig();
