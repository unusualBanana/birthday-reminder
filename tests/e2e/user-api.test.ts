/**
 * End-to-End API Tests for Birthday Reminder
 * Tests complete serverless workflow with file-based infrastructure
 */
import { cleanup, reset } from '@/infrastructure/factory';
import { handler as createUserHandler } from '@/presentation/lambda/handlers/users/create-user';
import { handler as deleteUserHandler } from '@/presentation/lambda/handlers/users/delete-user';
import { handler as getUserHandler } from '@/presentation/lambda/handlers/users/get-user';
import { handler as updateUserHandler } from '@/presentation/lambda/handlers/users/update-user';
import type { APIGatewayProxyEvent } from '@/presentation/lambda/types/api-gateway.types';

describe('Birthday Reminder API E2E Tests', () => {
  beforeAll(async () => {
    // Set up test environment variables for lambda wrapper
    process.env['NODE_ENV'] = 'test';
    process.env['INFRASTRUCTURE_TYPE'] = 'file-based';

    // Reset any existing infrastructure provider
    reset();
  });

  beforeEach(async () => {
    // Clean up test data files before each test
    const fs = await import('node:fs/promises');
    const path = await import('node:path');

    const testDataPath = path.join(process.cwd(), 'data/test');
    const files = ['users.json', 'messages.json', 'birthday-events.json', 'scheduled-events.json'];

    for (const file of files) {
      const filePath = path.join(testDataPath, file);
      try {
        await fs.writeFile(filePath, '[]');
      } catch (error) {
        // Ignore errors if file doesn't exist
      }
    }

    // Reset infrastructure provider between tests
    reset();
  });

  afterAll(async () => {
    await cleanup();
  });

  const createEvent = (
    method: string,
    path: string,
    body?: unknown,
    pathParameters?: Record<string, string>
  ): APIGatewayProxyEvent => ({
    body: body ? JSON.stringify(body) : null,
    headers: { 'Content-Type': 'application/json' },
    multiValueHeaders: {},
    httpMethod: method,
    isBase64Encoded: false,
    path,
    pathParameters: pathParameters || null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: {
      accountId: 'test',
      apiId: 'test-api',
      protocol: 'HTTP/1.1',
      httpMethod: method,
      path,
      stage: 'dev',
      requestId: 'test-request',
      requestTime: '21/Oct/2025:10:00:00 +0000',
      requestTimeEpoch: 1729500000000,
      identity: {
        sourceIp: '127.0.0.1',
        userAgent: 'test-client',
      },
    },
    resource: path,
  });

  describe('Complete User Management Workflow', () => {
    let userId: string;

    beforeEach(async () => {
      // Create a user for each test
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        birthday: '1990-03-15',
        timezone: 'America/New_York',
      };

      const event = createEvent('POST', '/user', userData);
      const response = await createUserHandler(event);

      console.log('Create user response status:', response.statusCode);
      console.log('Create user response body:', response.body);

      // If response is not successful, parse and check the error
      if (response.statusCode !== 201) {
        const body = JSON.parse(response.body);
        throw new Error(
          `Failed to create user (${response.statusCode}): ${body.error || body.message || 'Unknown error'}`
        );
      }

      const body = JSON.parse(response.body);

      // Check if response is successful before accessing data
      if (body.success && body.data && body.data.id) {
        userId = body.data.id;
      } else {
        throw new Error(`Failed to create user: ${body.error || 'Unknown error'}`);
      }
    });

    it('should create a new user successfully', async () => {
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        birthday: '1990-03-15',
        timezone: 'America/New_York',
      };

      const event = createEvent('POST', '/user', userData);
      const response = await createUserHandler(event);

      expect(response.statusCode).toBe(201);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toMatchObject({
        ...userData,
        birthday: '1990-03-15T00:00:00.000Z', // Date is converted to ISO string
      });
      expect(body.data.id).toBeDefined();
      expect(body.data.isActive).toBe(true);
      expect(body.data.createdAt).toBeDefined();

      // Store userId for subsequent tests
      userId = body.data.id;
    });

    it('should retrieve the created user', async () => {
      const event = createEvent('GET', `/user/${userId}`, undefined, { id: userId });
      const response = await getUserHandler(event);

      if (response.statusCode !== 200) {
        console.log('Get user response error:', JSON.parse(response.body));
      }
      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data.id).toBe(userId);
      expect(body.data.firstName).toBe('John');
      expect(body.data.lastName).toBe('Doe');
    });

    it('should update the user successfully', async () => {
      const updateData = {
        firstName: 'Jane',
        lastName: 'Smith',
        timezone: 'Europe/London',
      };

      const event = createEvent('PUT', `/user/${userId}`, updateData, { id: userId });
      const response = await updateUserHandler(event);

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data.firstName).toBe('Jane');
      expect(body.data.lastName).toBe('Smith');
      expect(body.data.timezone).toBe('Europe/London');
      expect(body.data.updatedAt).toBeDefined();
    });

    it('should delete the user successfully', async () => {
      const event = createEvent('DELETE', `/user/${userId}`, undefined, { id: userId });
      const response = await deleteUserHandler(event);

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('User deleted successfully');
    });

    it('should return 404 when trying to get deleted user', async () => {
      // Delete the user first
      const deleteEvent = createEvent('DELETE', `/user/${userId}`, undefined, { id: userId });
      await deleteUserHandler(deleteEvent);

      // Now try to get the deleted user
      const event = createEvent('GET', `/user/${userId}`, undefined, { id: userId });
      const response = await getUserHandler(event);

      expect(response.statusCode).toBe(404);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('User not found');
    });
  });

  describe('Validation and Error Handling', () => {
    it('should validate required fields when creating user', async () => {
      const invalidData = {
        firstName: '',
        lastName: 'Doe',
        // birthday missing
        timezone: 'America/New_York',
      };

      const event = createEvent('POST', '/user', invalidData);
      const response = await createUserHandler(event);

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Validation failed');
    });

    it('should handle invalid JSON gracefully', async () => {
      const event = createEvent('POST', '/user');
      event.body = '{ invalid json';

      const response = await createUserHandler(event);

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Invalid JSON in request body');
    });

    it('should handle missing path parameters', async () => {
      const event = createEvent('GET', '/user/undefined');
      // Explicitly set to null to test missing params
      event.pathParameters = null;

      const response = await getUserHandler(event);

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('id is required');
    });
  });
});
