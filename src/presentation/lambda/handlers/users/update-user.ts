/**
 * Update User Lambda Handler
 * PUT /user/{id}
 */
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from '../../types/api-gateway.types';
import { createSuccessResponse } from '../../shared/api-response.helper';
import { withLambdaHandler, parseJSONBody, getPathParameter } from '../../shared/lambda-wrapper';
import { validateRequestBody, UpdateUserRequestSchema } from '@/presentation/shared/request.validator';
import type { InfrastructureProvider } from '@/infrastructure/shared/interfaces';

async function updateUserHandler(
  event: APIGatewayProxyEvent,
  provider: InfrastructureProvider
): Promise<APIGatewayProxyResult> {
  // Get user ID from path parameters
  const userId = getPathParameter(event, 'id');
  
  // Parse and validate request body
  const body = parseJSONBody(event.body);
  const updates = validateRequestBody(UpdateUserRequestSchema, body);
  
  // Get user service from infrastructure provider
  const userService = provider.getUserService();
  
  // Convert birthday string to Date if provided and update user
  const updateData: {
    firstName?: string;
    lastName?: string;
    birthday?: Date;
    timezone?: string;
  } = {};

  if (updates.firstName) updateData.firstName = updates.firstName;
  if (updates.lastName) updateData.lastName = updates.lastName;
  if (updates.birthday) updateData.birthday = new Date(updates.birthday);
  if (updates.timezone) updateData.timezone = updates.timezone;

  const updatedUser = await userService.updateUser(userId, updateData);
  
  return createSuccessResponse(updatedUser, 200);
}

// Export the wrapped handler
export const handler = withLambdaHandler(updateUserHandler);