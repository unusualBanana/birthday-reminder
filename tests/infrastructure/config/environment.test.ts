/**
 * Environment Configuration Tests
 * Verifies that environment variable loading and validation works correctly
 */
import {
  getEnvironmentVariables,
  loadEnvironmentVariables,
  resetEnvironmentCache,
  validateEnvironmentVariables,
} from '@/infrastructure/config/environment';

describe('Environment Configuration', () => {
  beforeEach(() => {
    // Reset environment cache before each test
    resetEnvironmentCache();
  });

  describe('loadEnvironmentVariables', () => {
    it('should load environment variables without errors', () => {
      expect(() => loadEnvironmentVariables()).not.toThrow();
    });
  });

  describe('validateEnvironmentVariables', () => {
    it('should validate environment variables successfully in test mode', () => {
      // Set up test environment
      // biome-ignore lint/complexity/useLiteralKeys: Standard environment variables
      process.env['NODE_ENV'] = 'test';
      // biome-ignore lint/complexity/useLiteralKeys: Standard environment variables
      process.env['INFRASTRUCTURE_TYPE'] = 'file-based';

      loadEnvironmentVariables();
      const env = validateEnvironmentVariables();

      expect(env.NODE_ENV).toBe('test');
      expect(env.INFRASTRUCTURE_TYPE).toBe('file-based');
      expect(env.LOG_LEVEL).toBeDefined();
      expect(env.DATA_PATH).toBeDefined();
      expect(env.WEBHOOK_URL).toBeDefined();
      expect(env.WEBHOOK_TIMEOUT).toBeGreaterThan(0);
      expect(env.DEFAULT_TIMEZONE).toBe('UTC');
    });

    it('should provide default values for missing optional variables', () => {
      // Ensure basic required environment
      // biome-ignore lint/complexity/useLiteralKeys: Standard environment variables
      process.env['NODE_ENV'] = 'test';

      const env = validateEnvironmentVariables();

      expect(env.NODE_ENV).toBe('test');
      expect(env.LOG_LEVEL).toBe('error'); // From .env.test
      expect(env.INFRASTRUCTURE_TYPE).toBe('file-based');
      expect(env.DEFAULT_TIMEZONE).toBe('UTC');
    });
  });

  describe('getEnvironmentVariables', () => {
    it('should cache environment variables', () => {
      const env1 = getEnvironmentVariables();
      const env2 = getEnvironmentVariables();

      expect(env1).toBe(env2); // Should be the same object reference (cached)
    });

    it('should return consistent environment configuration', () => {
      const env = getEnvironmentVariables();

      expect(env).toHaveProperty('NODE_ENV');
      expect(env).toHaveProperty('LOG_LEVEL');
      expect(env).toHaveProperty('INFRASTRUCTURE_TYPE');
      expect(env).toHaveProperty('DATA_PATH');
      expect(env).toHaveProperty('WEBHOOK_URL');
      expect(env).toHaveProperty('WEBHOOK_TIMEOUT');
      expect(env).toHaveProperty('DEFAULT_TIMEZONE');
    });
  });

  describe('resetEnvironmentCache', () => {
    it('should reset cache and reload environment variables', () => {
      const env1 = getEnvironmentVariables();

      resetEnvironmentCache();

      const env2 = getEnvironmentVariables();

      // Should be different object references after reset
      expect(env1).not.toBe(env2);
      // But should have the same values
      expect(env1).toEqual(env2);
    });
  });

  describe('Environment File Loading', () => {
    it('should prioritize test environment file in test mode', () => {
      // biome-ignore lint/complexity/useLiteralKeys: Standard environment variables
      process.env['NODE_ENV'] = 'test';

      loadEnvironmentVariables();
      const env = getEnvironmentVariables();

      // In test mode, LOG_LEVEL should be 'error' from .env.test
      expect(env.LOG_LEVEL).toBe('error');
      expect(env.DATA_PATH).toBe('./data/test');
    });
  });
});
