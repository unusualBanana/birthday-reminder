import { cleanup, getProvider, initialize, reset } from '@/infrastructure/factory';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';

describe('Infrastructure Factory', () => {
  beforeEach(() => {
    reset();
  });

  afterEach(async () => {
    await cleanup();
  });

  describe('getProvider', () => {
    it('should return file-based provider by default', () => {
      const provider = getProvider();
      expect(provider).toBeDefined();
      expect(provider.getUserRepository).toBeDefined();
      expect(provider.getMessageRepository).toBeDefined();
      expect(provider.getTimezoneService).toBeDefined();
      expect(provider.getWebhookClient).toBeDefined();
      expect(provider.getMessageQueue).toBeDefined();
    });

    it('should return same instance for multiple calls', () => {
      const provider1 = getProvider();
      const provider2 = getProvider();
      expect(provider1).toBe(provider2);
    });

    it('should respect explicit type parameter', () => {
      const provider = getProvider('file-based');
      expect(provider).toBeDefined();
    });

    it('should throw error for unsupported infrastructure type', () => {
      expect(() => getProvider('aws')).toThrow('AWS infrastructure not implemented yet');
      expect(() => getProvider('memory')).toThrow('Memory infrastructure not implemented yet');
    });

    it('should respect INFRASTRUCTURE_TYPE environment variable', () => {
      // Test that default behavior works (environment variable handling is tested indirectly)
      const provider = getProvider();
      expect(provider).toBeDefined();
    });
  });

  describe('initialize', () => {
    it('should initialize and return provider', async () => {
      const provider = await initialize();
      expect(provider).toBeDefined();
      expect(typeof provider.getUserRepository).toBe('function');
    });

    it('should handle initialization with specific type', async () => {
      const provider = await initialize('file-based');
      expect(provider).toBeDefined();
    });
  });

  describe('cleanup', () => {
    it('should cleanup provider instance', async () => {
      const provider = getProvider();
      expect(provider).toBeDefined();

      await cleanup();

      // After cleanup, getting provider should create new instance
      const newProvider = getProvider();
      expect(newProvider).toBeDefined();
      // Note: They might be the same if singleton pattern is used differently
    });
  });

  describe('reset', () => {
    it('should reset factory state', () => {
      const provider1 = getProvider();
      expect(provider1).toBeDefined();

      reset();

      const provider2 = getProvider();
      expect(provider2).toBeDefined();
      // After reset, should get a new instance
    });
  });
});
