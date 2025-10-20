/**
 * Get User Lambda Handler
 * GET /user/{id}
 */
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from '../../types/api-gateway.types';
import { createSuccessResponse, createErrorResponse } from '../../shared/api-response.helper';
import { withLambdaHandler, getPathParameter } from '../../shared/lambda-wrapper';
import type { InfrastructureProvider } from '@/infrastructure/shared/interfaces';

async function getUserHandler(
  event: APIGatewayProxyEvent,
  provider: InfrastructureProvider
): Promise<APIGatewayProxyResult> {
  // Get user ID from path parameters
  const userId = getPathParameter(event, 'id');
  
  // Get user service from infrastructure provider
  const userService = provider.getUserService();
  
  // Retrieve user by ID
  const user = await userService.getUserById(userId);
  
  if (!user) {
    return createErrorResponse('User not found', 404);
  }
  
  return createSuccessResponse(user, 200);
}

// Export the wrapped handler
export const handler = withLambdaHandler(getUserHandler);