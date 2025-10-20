/**
 * Infrastructure configuration interface
 * Defines the contract for all infrastructure implementations
 */
export interface InfrastructureConfig {
  // Infrastructure type
  type: 'file-based' | 'aws' | 'memory';

  // Storage configuration
  storage: {
    dataPath?: string;
    region?: string;
    endpoint?: string;
  };

  // Webhook configuration
  webhook: {
    url: string;
    timeout: number;
  };

  // Application settings
  application: {
    defaultTimezone: string;
    supportedTimezones: string[];
  };

  // Environment
  environment: {
    nodeEnv: 'development' | 'production' | 'test';
    logLevel: 'debug' | 'info' | 'warn' | 'error';
  };
}
