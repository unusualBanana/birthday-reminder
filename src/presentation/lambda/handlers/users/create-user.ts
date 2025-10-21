import type { InfrastructureProvider } from '@/infrastructure/shared/interfaces';
import {
  CreateUserRequestSchema,
  validateRequestBody,
} from '@/presentation/shared/request.validator';
import { createSuccessResponse } from '../../shared/api-response.helper';
import { parseJSONBody, withLambdaHandler } from '../../shared/lambda-wrapper';
/**
 * Create User Lambda Handler
 * POST /user
 */
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from '../../types/api-gateway.types';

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
