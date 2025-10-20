import {
  MessageDeliveryService,
  type MessageRepositoryInterface,
  type WebhookClientInterface,
} from '@/application';
import { BirthdayMessage } from '@/domain/entities/birthday-message.entity';

describe('MessageDeliveryService Application Logic', () => {
  let deliveryService: MessageDeliveryService;
  let mockMessageRepository: jest.Mocked<MessageRepositoryInterface>;
  let mockWebhookClient: jest.Mocked<WebhookClientInterface>;

  beforeEach(() => {
    mockMessageRepository = {
      save: jest.fn(),
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findPendingMessages: jest.fn(),
      update: jest.fn(),
    };

    mockWebhookClient = {
      sendBirthdayMessage: jest.fn(),
    };

    deliveryService = new MessageDeliveryService(mockMessageRepository, mockWebhookClient);
  });

  describe('processMessage', () => {
    const pendingMessage = BirthdayMessage.create({
      id: 'msg-123',
      userId: 'user-123',
      message: "Hey, John Doe, it's your birthday.",
      scheduledAt: new Date('2025-03-15T09:00:00'),
      status: 'pending',
      attemptCount: 0,
      createdAt: new Date(),
    });

    it('should throw error when message not found', async () => {
      mockMessageRepository.findById.mockResolvedValue(null);

      await expect(deliveryService.processMessage('non-existent')).rejects.toThrow(
        'Message with ID non-existent not found'
      );

      expect(mockWebhookClient.sendBirthdayMessage).not.toHaveBeenCalled();
    });

    it('should skip processing if message already sent', async () => {
      const sentMessage = BirthdayMessage.create({
        ...pendingMessage,
        status: 'sent',
        sentAt: new Date(),
      });

      mockMessageRepository.findById.mockResolvedValue(sentMessage);

      await deliveryService.processMessage('msg-123');

      expect(mockWebhookClient.sendBirthdayMessage).not.toHaveBeenCalled();
      expect(mockMessageRepository.update).not.toHaveBeenCalled();
    });

    it('should successfully send message and mark as sent', async () => {
      mockMessageRepository.findById.mockResolvedValue(pendingMessage);
      mockWebhookClient.sendBirthdayMessage.mockResolvedValue();

      await deliveryService.processMessage('msg-123');

      expect(mockWebhookClient.sendBirthdayMessage).toHaveBeenCalledWith(pendingMessage);
      expect(mockMessageRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'msg-123',
          status: 'sent',
          sentAt: expect.any(Date),
          errorMessage: undefined,
        })
      );
    });

    it('should mark message as failed when webhook fails', async () => {
      const webhookError = new Error('Webhook timeout');

      mockMessageRepository.findById.mockResolvedValue(pendingMessage);
      mockWebhookClient.sendBirthdayMessage.mockRejectedValue(webhookError);

      await expect(deliveryService.processMessage('msg-123')).rejects.toThrow('Webhook timeout');

      expect(mockMessageRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'msg-123',
          status: 'failed',
          attemptCount: 1, // Incremented
          errorMessage: 'Webhook timeout',
        })
      );
    });

    it('should increment attempt count when marking as failed', async () => {
      const messageWithAttempts = BirthdayMessage.create({
        ...pendingMessage,
        attemptCount: 2,
      });

      mockMessageRepository.findById.mockResolvedValue(messageWithAttempts);
      mockWebhookClient.sendBirthdayMessage.mockRejectedValue(new Error('Network error'));

      await expect(deliveryService.processMessage('msg-123')).rejects.toThrow('Network error');

      expect(mockMessageRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          attemptCount: 3, // Incremented from 2 to 3
          errorMessage: 'Network error',
        })
      );
    });

    it('should handle unknown error types', async () => {
      mockMessageRepository.findById.mockResolvedValue(pendingMessage);
      mockWebhookClient.sendBirthdayMessage.mockRejectedValue('String error');

      await expect(deliveryService.processMessage('msg-123')).rejects.toBe('String error');

      expect(mockMessageRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          errorMessage: 'Unknown error',
        })
      );
    });
  });

  describe('canRetry', () => {
    it('should return true for failed message under max attempts', async () => {
      const failedMessage = BirthdayMessage.create({
        id: 'msg-123',
        userId: 'user-123',
        message: 'Test message',
        scheduledAt: new Date(),
        status: 'failed',
        attemptCount: 2, // Under max of 3
        createdAt: new Date(),
        errorMessage: 'Test error',
      });

      mockMessageRepository.findById.mockResolvedValue(failedMessage);

      const result = await deliveryService.canRetry('msg-123');

      expect(result).toBe(true);
    });

    it('should return false for failed message at max attempts', async () => {
      const failedMessage = BirthdayMessage.create({
        id: 'msg-123',
        userId: 'user-123',
        message: 'Test message',
        scheduledAt: new Date(),
        status: 'failed',
        attemptCount: 3, // At max
        createdAt: new Date(),
        errorMessage: 'Test error',
      });

      mockMessageRepository.findById.mockResolvedValue(failedMessage);

      const result = await deliveryService.canRetry('msg-123');

      expect(result).toBe(false);
    });

    it('should return false for sent message', async () => {
      const sentMessage = BirthdayMessage.create({
        id: 'msg-123',
        userId: 'user-123',
        message: 'Test message',
        scheduledAt: new Date(),
        status: 'sent',
        attemptCount: 0,
        createdAt: new Date(),
        sentAt: new Date(),
      });

      mockMessageRepository.findById.mockResolvedValue(sentMessage);

      const result = await deliveryService.canRetry('msg-123');

      expect(result).toBe(false);
    });

    it('should return false for non-existent message', async () => {
      mockMessageRepository.findById.mockResolvedValue(null);

      const result = await deliveryService.canRetry('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('getMessageStatus', () => {
    it('should return status for existing message', async () => {
      const message = BirthdayMessage.create({
        id: 'msg-123',
        userId: 'user-123',
        message: 'Test message',
        scheduledAt: new Date(),
        status: 'sent',
        attemptCount: 1,
        createdAt: new Date(),
        sentAt: new Date('2025-03-15T10:00:00'),
      });

      mockMessageRepository.findById.mockResolvedValue(message);

      const result = await deliveryService.getMessageStatus('msg-123');

      expect(result).toEqual({
        status: 'sent',
        attemptCount: 1,
        sentAt: new Date('2025-03-15T10:00:00'),
      });
    });

    it('should return status with error message for failed message', async () => {
      const message = BirthdayMessage.create({
        id: 'msg-123',
        userId: 'user-123',
        message: 'Test message',
        scheduledAt: new Date(),
        status: 'failed',
        attemptCount: 2,
        createdAt: new Date(),
        errorMessage: 'Webhook timeout',
      });

      mockMessageRepository.findById.mockResolvedValue(message);

      const result = await deliveryService.getMessageStatus('msg-123');

      expect(result).toEqual({
        status: 'failed',
        attemptCount: 2,
        errorMessage: 'Webhook timeout',
      });
    });

    it('should return null for non-existent message', async () => {
      mockMessageRepository.findById.mockResolvedValue(null);

      const result = await deliveryService.getMessageStatus('non-existent');

      expect(result).toBeNull();
    });

    it('should handle pending message without optional fields', async () => {
      const message = BirthdayMessage.create({
        id: 'msg-123',
        userId: 'user-123',
        message: 'Test message',
        scheduledAt: new Date(),
        status: 'pending',
        attemptCount: 0,
        createdAt: new Date(),
      });

      mockMessageRepository.findById.mockResolvedValue(message);

      const result = await deliveryService.getMessageStatus('msg-123');

      expect(result).toEqual({
        status: 'pending',
        attemptCount: 0,
      });
    });
  });
});
