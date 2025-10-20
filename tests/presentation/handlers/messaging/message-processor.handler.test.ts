/**
 * Unit Tests for Message Processor Handler
 */
import { handler as messageProcessorHandler } from '@/presentation/lambda/handlers/messaging/message-processor';

// Mock console methods to avoid noise in tests
const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

// Mock the factory for controlled testing
jest.mock('@/infrastructure/factory', () => ({
  getProvider: jest.fn(() => ({
    getMessageDeliveryService: () => ({
      processMessage: jest.fn().mockResolvedValue(undefined),
    }),
  })),
}));

describe('Message Processor Handler', () => {
  const mockDeliveryService = {
    processMessage: jest.fn(),
  };

  const mockProvider = {
    getMessageDeliveryService: () => mockDeliveryService,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    consoleSpy.mockClear();
    consoleErrorSpy.mockClear();
    (require('@/infrastructure/factory').getProvider as jest.Mock).mockReturnValue(mockProvider);
  });

  afterAll(() => {
    consoleSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  const createSQSEvent = (messageBody: unknown) => ({
    Records: [
      {
        messageId: 'test-message-id-1',
        receiptHandle: 'test-receipt-handle-1',
        body: JSON.stringify(messageBody),
        attributes: {
          ApproximateReceiveCount: '1',
          SentTimestamp: '1729500000000',
          SenderId: 'AIDAIT2UOQQY3AUEKVGXU',
          ApproximateFirstReceiveTimestamp: '1729500000000',
        },
        messageAttributes: {},
        md5OfBody: 'test-md5',
        eventSource: 'aws:sqs',
        eventSourceARN: 'arn:aws:sqs:us-east-1:123456789012:birthday-messages',
        awsRegion: 'us-east-1',
      },
    ],
  });

  it('should process valid birthday message successfully', async () => {
    const messageBody = {
      messageId: 'msg-123',
      userId: 'user-123',
      firstName: 'John',
      lastName: 'Doe',
      birthday: '1990-03-15',
      timezone: 'America/New_York',
      webhookUrl: 'https://example.com/webhook',
    };

    mockDeliveryService.processMessage.mockResolvedValue(undefined);

    const event = createSQSEvent(messageBody);
    await messageProcessorHandler(event);

    expect(mockDeliveryService.processMessage).toHaveBeenCalledTimes(1);
    expect(mockDeliveryService.processMessage).toHaveBeenCalledWith('msg-123');

    // Verify console logs
    expect(consoleSpy).toHaveBeenCalledWith('Processing 1 messages from SQS');
    expect(consoleSpy).toHaveBeenCalledWith('Processing message: test-message-id-1');
    expect(consoleSpy).toHaveBeenCalledWith('Successfully processed message: msg-123');
    expect(consoleSpy).toHaveBeenCalledWith('All SQS messages processed successfully');
  });

  it('should handle multiple messages', async () => {
    const messageBody1 = {
      messageId: 'msg-123',
      userId: 'user-123',
      firstName: 'John',
      lastName: 'Doe',
      birthday: '1990-03-15',
      timezone: 'America/New_York',
      webhookUrl: 'https://example.com/webhook',
    };

    const messageBody2 = {
      messageId: 'msg-456',
      userId: 'user-456',
      firstName: 'Jane',
      lastName: 'Smith',
      birthday: '1985-07-20',
      timezone: 'Europe/London',
      webhookUrl: 'https://example.com/webhook2',
    };

    mockDeliveryService.processMessage.mockResolvedValue(undefined);

    const event = {
      Records: [
        {
          messageId: 'test-message-id-1',
          receiptHandle: 'test-receipt-handle-1',
          body: JSON.stringify(messageBody1),
          attributes: {
            ApproximateReceiveCount: '1',
            SentTimestamp: '1729500000000',
            SenderId: 'AIDAIT2UOQQY3AUEKVGXU',
            ApproximateFirstReceiveTimestamp: '1729500000000',
          },
          messageAttributes: {},
          md5OfBody: 'test-md5-1',
          eventSource: 'aws:sqs',
          eventSourceARN: 'arn:aws:sqs:us-east-1:123456789012:birthday-messages',
          awsRegion: 'us-east-1',
        },
        {
          messageId: 'test-message-id-2',
          receiptHandle: 'test-receipt-handle-2',
          body: JSON.stringify(messageBody2),
          attributes: {
            ApproximateReceiveCount: '1',
            SentTimestamp: '1729500000000',
            SenderId: 'AIDAIT2UOQQY3AUEKVGXU',
            ApproximateFirstReceiveTimestamp: '1729500000000',
          },
          messageAttributes: {},
          md5OfBody: 'test-md5-2',
          eventSource: 'aws:sqs',
          eventSourceARN: 'arn:aws:sqs:us-east-1:123456789012:birthday-messages',
          awsRegion: 'us-east-1',
        },
      ],
    };

    await messageProcessorHandler(event);

    expect(mockDeliveryService.processMessage).toHaveBeenCalledTimes(2);
    expect(mockDeliveryService.processMessage).toHaveBeenNthCalledWith(1, 'msg-123');
    expect(mockDeliveryService.processMessage).toHaveBeenNthCalledWith(2, 'msg-456');

    expect(consoleSpy).toHaveBeenCalledWith('Processing 2 messages from SQS');
  });

  it('should handle invalid JSON in message body', async () => {
    const event = {
      Records: [
        {
          messageId: 'test-message-id-1',
          receiptHandle: 'test-receipt-handle-1',
          body: '{ invalid json',
          attributes: {
            ApproximateReceiveCount: '1',
            SentTimestamp: '1729500000000',
            SenderId: 'AIDAIT2UOQQY3AUEKVGXU',
            ApproximateFirstReceiveTimestamp: '1729500000000',
          },
          messageAttributes: {},
          md5OfBody: 'test-md5',
          eventSource: 'aws:sqs',
          eventSourceARN: 'arn:aws:sqs:us-east-1:123456789012:birthday-messages',
          awsRegion: 'us-east-1',
        },
      ],
    };

    // Expect the handler to throw due to JSON parsing error
    await expect(messageProcessorHandler(event)).rejects.toThrow(SyntaxError);

    expect(mockDeliveryService.processMessage).not.toHaveBeenCalled();
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'SQS message processing failed',
      expect.any(SyntaxError)
    );
  });

  it('should handle message processing service errors', async () => {
    const messageBody = {
      messageId: 'msg-789',
      userId: 'user-123',
      firstName: 'John',
      lastName: 'Doe',
      birthday: '1990-03-15',
      timezone: 'America/New_York',
      webhookUrl: 'https://example.com/webhook',
    };

    const error = new Error('Webhook delivery failed');
    mockDeliveryService.processMessage.mockRejectedValue(error);

    const event = createSQSEvent(messageBody);

    // Expect the handler to throw the error
    await expect(messageProcessorHandler(event)).rejects.toThrow(error);

    expect(mockDeliveryService.processMessage).toHaveBeenCalledTimes(1);
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Failed to process SQS record: test-message-id-1',
      error
    );
    expect(consoleErrorSpy).toHaveBeenCalledWith('SQS message processing failed', error);
  });
});
