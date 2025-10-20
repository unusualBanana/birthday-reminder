import { cleanup, getProvider } from '@/infrastructure/factory';
import type { InfrastructureProvider } from '@/infrastructure/shared/interfaces';
/**
 * Create User Handler Tests
 */
import { handler } from '@/presentation/lambda/handlers/users/create-user';
import type { APIGatewayProxyEvent } from '@/presentation/lambda/types/api-gateway.types';

// Mock the infrastructure factory
jest.mock('@/infrastructure/factory');

describe('CreateUser Lambda Handler', () => {
  const mockGetProvider = getProvider as jest.MockedFunction<typeof getProvider>;
  let mockUserService: {
    createUser: jest.MockedFunction<(...args: unknown[]) => Promise<unknown>>;
  };

  beforeEach(() => {
    mockUserService = {
      createUser: jest.fn(),
    };

    mockGetProvider.mockReturnValue({
      getUserService: () => mockUserService,
    } as unknown as InfrastructureProvider);
  });

  afterEach(async () => {
    await cleanup();
    jest.clearAllMocks();
  });

  const createEvent = (body: unknown): APIGatewayProxyEvent => ({
    body: JSON.stringify(body),
    headers: {},
    multiValueHeaders: {},
    httpMethod: 'POST',
    isBase64Encoded: false,
    path: '/user',
    pathParameters: null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: {
      accountId: 'test',
      apiId: 'test',
      protocol: 'http',
      httpMethod: 'POST',
      path: '/user',
      stage: 'dev',
      requestId: 'test',
      requestTime: '2025-10-21T10:00:00Z',
      requestTimeEpoch: 1729500000000,
      identity: {
        sourceIp: '127.0.0.1',
        userAgent: 'test',
      },
    },
    resource: '/user',
  });

  it('should create user and return 201 response', async () => {
    const userData = {
      firstName: 'John',
      lastName: 'Doe',
      birthday: '1990-03-15',
      timezone: 'America/New_York',
    };

    const expectedUser = {
      id: 'user-123',
      ...userData,
      birthday: new Date('1990-03-15'),
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
    };
    mockUserService.createUser.mockResolvedValue(expectedUser);

    const event = createEvent(userData);
    const result = await handler(event);

    expect(result.statusCode).toBe(201);
    const body = JSON.parse(result.body);
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      ...expectedUser,
      birthday: expectedUser.birthday.toISOString(),
      createdAt: expectedUser.createdAt.toISOString(),
      updatedAt: expectedUser.updatedAt.toISOString(),
    });
    expect(mockUserService.createUser).toHaveBeenCalledWith({
      ...userData,
      birthday: new Date('1990-03-15'),
    });
  });

  it('should return 400 for validation errors', async () => {
    const invalidData = {
      firstName: '', // Invalid - empty
      lastName: 'Doe',
      birthday: '1990-03-15',
      timezone: 'America/New_York',
    };

    const event = createEvent(invalidData);
    const result = await handler(event);

    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('First name is required');
  });

  it('should return 400 for missing body', async () => {
    const event = createEvent(null);
    event.body = null;

    const result = await handler(event);

    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('Request body is required');
  });

  it('should handle service errors', async () => {
    const userData = {
      firstName: 'John',
      lastName: 'Doe',
      birthday: '1990-03-15',
      timezone: 'America/New_York',
    };

    mockUserService.createUser.mockRejectedValue(new Error('Database connection failed'));

    const event = createEvent(userData);
    const result = await handler(event);

    expect(result.statusCode).toBe(500);
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toBe('Database connection failed');
  });
});
