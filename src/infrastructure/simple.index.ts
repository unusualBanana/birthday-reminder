/**
 * Infrastructure layer main entry point
 * Provides factory-based infrastructure selection
 */

// Factory functions for creating infrastructure providers
export { getProvider, initialize, cleanup, reset } from './factory';

// Shared interfaces and types
export type {
  InfrastructureProvider,
  InfrastructureConfig,
} from './shared/interfaces';

// Shared configuration
export { config, type EnvironmentConfig } from './shared/config/simple.config';

// Direct access to implementations (for specific use cases)
export * from './implementations/file-based';
