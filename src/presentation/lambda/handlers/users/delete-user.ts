import type { InfrastructureProvider } from '@/infrastructure/shared/interfaces';
import { createErrorResponse, createSuccessResponse } from '../../shared/api-response.helper';
import { getPathParameter, withLambdaHandler } from '../../shared/lambda-wrapper';
/**
 * Delete User Lambda Handler
 * DELETE /user/{id}
 */
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from '../../types/api-gateway.types';

async function deleteUserHandler(
  event: APIGatewayProxyEvent,
  provider: InfrastructureProvider
): Promise<APIGatewayProxyResult> {
  // Get user ID from path parameters
  const userId = getPathParameter(event, 'id');

  // Get user service from infrastructure provider
  const userService = provider.getUserService();

  // Delete user by ID
  const deleted = await userService.deleteUser(userId);

  if (!deleted) {
    return createErrorResponse('User not found', 404);
  }

  return createSuccessResponse(null, 200, 'User deleted successfully');
}

// Export the wrapped handler
export const handler = withLambdaHandler(deleteUserHandler);
