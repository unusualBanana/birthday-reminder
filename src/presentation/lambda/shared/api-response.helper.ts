/**
 * API response helper utilities for Lambda functions
 */
import type { APIGatewayProxyResult } from '../types/api-gateway.types';

export interface APIResponse {
  success: boolean;
  data?: unknown;
  error?: string;
  message?: string;
}

export function createAPIResponse(
  statusCode: number,
  body: APIResponse,
  headers: Record<string, string> = {}
): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers':
        'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      ...headers,
    },
    body: JSON.stringify(body),
  };
}

export function createSuccessResponse(
  data: unknown,
  statusCode = 200,
  message?: string
): APIGatewayProxyResult {
  return createAPIResponse(statusCode, {
    success: true,
    data,
    ...(message && { message }),
  });
}

export function createErrorResponse(error: string, statusCode = 400): APIGatewayProxyResult {
  return createAPIResponse(statusCode, {
    success: false,
    error,
  });
}

export function handleLambdaError(error: unknown): APIGatewayProxyResult {
  console.error('Lambda handler error:', error);

  if (error instanceof Error) {
    // Domain validation errors
    if (error.message.includes('required') || error.message.includes('Invalid')) {
      return createErrorResponse(error.message, 400);
    }

    // Not found errors
    if (error.message.includes('not found')) {
      return createErrorResponse(error.message, 404);
    }

    // Return the actual error message for known errors
    return createErrorResponse(error.message, 500);
  }

  // Generic server error for unknown errors
  return createErrorResponse('Internal server error', 500);
}
