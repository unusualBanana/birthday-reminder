/**
 * Create User Lambda Handler
 * POST /user
 */
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from '../../types/api-gateway.types';
import { createSuccessResponse } from '../../shared/api-response.helper';
import { withLambdaHandler, parseJSONBody } from '../../shared/lambda-wrapper';
import { validateRequestBody, CreateUserRequestSchema } from '@/presentation/shared/request.validator';
import type { InfrastructureProvider } from '@/infrastructure/shared/interfaces';

async function createUserHandler(
  event: APIGatewayProxyEvent,
  provider: InfrastructureProvider
): Promise<APIGatewayProxyResult> {
  // Parse and validate request body
  const body = parseJSONBody(event.body);
  const userData = validateRequestBody(CreateUserRequestSchema, body);
  
  // Get user service from infrastructure provider
  const userService = provider.getUserService();
  
  // Convert birthday string to Date and create user
  const user = await userService.createUser({
    ...userData,
    birthday: new Date(userData.birthday),
  });
  
  return createSuccessResponse(user, 201);
}

// Export the wrapped handler
export const handler = withLambdaHandler(createUserHandler);