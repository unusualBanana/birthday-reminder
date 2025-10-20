import { getEnvironmentVariables } from '../config/environment';
/**
 * Infrastructure factory
 * Creates appropriate infrastructure implementation based on configuration
 */
import type { InfrastructureConfig, InfrastructureProvider } from '../shared/interfaces';

// Import available implementations
import { SimpleContainer } from '../implementations/file-based/di/simple.container';

let instance: InfrastructureProvider | null = null;
let currentType: InfrastructureConfig['type'] | null = null;

/**
 * Get infrastructure type from environment
 */
function getInfrastructureType(): InfrastructureConfig['type'] {
  const env = getEnvironmentVariables();
  return env.INFRASTRUCTURE_TYPE;
}

/**
 * Get infrastructure provider based on configuration
 */
export function getProvider(
  infrastructureType?: InfrastructureConfig['type']
): InfrastructureProvider {
  const type = infrastructureType || getInfrastructureType();

  // Return singleton instance if already created for the same type
  if (instance && currentType === type) {
    return instance;
  }

  // Create new instance based on type
  switch (type) {
    case 'file-based':
      instance = new SimpleContainer();
      break;

    case 'aws':
      // TODO: Implement AWS infrastructure
      throw new Error('AWS infrastructure not implemented yet. Use file-based for now.');

    case 'memory':
      // TODO: Implement in-memory infrastructure for testing
      throw new Error('Memory infrastructure not implemented yet. Use file-based for now.');

    default:
      throw new Error(`Unsupported infrastructure type: ${type}`);
  }

  currentType = type;
  return instance;
}

/**
 * Reset factory (useful for testing)
 */
export function reset(): void {
  instance = null;
  currentType = null;
}

/**
 * Initialize infrastructure provider
 */
export async function initialize(
  type?: InfrastructureConfig['type']
): Promise<InfrastructureProvider> {
  const provider = getProvider(type);

  if (provider.initialize) {
    await provider.initialize();
  }

  return provider;
}

/**
 * Cleanup infrastructure provider
 */
export async function cleanup(): Promise<void> {
  if (instance?.cleanup) {
    await instance.cleanup();
  }
  reset();
}
