import { loadEnvironmentVariables } from '@/infrastructure/config/environment';
import { getProvider } from '@/infrastructure/factory';
import type { InfrastructureProvider } from '@/infrastructure/shared/interfaces';
/**
 * Lambda wrapper utilities for common functionality
 */
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from '../types/api-gateway.types';
import { handleLambdaError } from './api-response.helper';

export type LambdaHandler = (event: APIGatewayProxyEvent) => Promise<APIGatewayProxyResult>;

/**
 * Wraps a Lambda handler with common error handling and infrastructure setup
 */
export function withLambdaHandler(
  handler: (
    event: APIGatewayProxyEvent,
    provider: InfrastructureProvider
  ) => Promise<APIGatewayProxyResult>
): LambdaHandler {
  return async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
      // Load environment variables first
      loadEnvironmentVariables();

      // Initialize infrastructure provider
      const provider = getProvider();

      // Execute handler with provider
      return await handler(event, provider);
    } catch (error) {
      return handleLambdaError(error);
    }
  };
}

/**
 * Parse JSON body safely
 */
export function parseJSONBody<T = unknown>(body: string | null): T {
  if (!body) {
    throw new Error('Request body is required');
  }

  try {
    return JSON.parse(body) as T;
  } catch {
    throw new Error('Invalid JSON in request body');
  }
}

/**
 * Get path parameter safely
 */
export function getPathParameter(event: APIGatewayProxyEvent, paramName: string): string {
  const value = event.pathParameters?.[paramName];
  if (!value) {
    throw new Error(`${paramName} is required in path parameters`);
  }
  return value;
}

/**
 * Get query parameter safely
 */
export function getQueryParameter(
  event: APIGatewayProxyEvent,
  paramName: string,
  required = false
): string | undefined {
  const value = event.queryStringParameters?.[paramName];
  if (required && !value) {
    throw new Error(`${paramName} is required in query parameters`);
  }
  return value;
}
