import { BirthdayMessage } from '../../../src/domain/entities/birthday-message.entity';
import { ValidationError } from '../../../src/domain/types';

// Helper function to create valid message data
const createValidMessageData = (overrides: Record<string, unknown> = {}) => ({
  id: 'msg-123',
  userId: 'user-123',
  message: "Hey, John Doe, it's your birthday.",
  scheduledAt: new Date('2025-03-15T09:00:00Z'),
  status: 'pending' as const,
  attemptCount: 0,
  createdAt: new Date(),
  ...overrides,
});

describe('BirthdayMessage Domain Entity', () => {
  const validMessageId = 'msg-123';
  const validUserId = 'user-123';
  const validMessage = "Hey, John Doe, it's your birthday.";
  const validScheduledAt = new Date('2025-03-15T09:00:00Z');

  describe('constructor and validation', () => {
    it('should create valid message with all required fields', () => {
      const message = BirthdayMessage.create(createValidMessageData());

      expect(message.id).toBe(validMessageId);
      expect(message.userId).toBe(validUserId);
      expect(message.message).toBe(validMessage);
      expect(message.scheduledAt).toEqual(validScheduledAt);
      expect(message.status).toBe('pending');
      expect(message.attemptCount).toBe(0);
      expect(message.createdAt).toBeInstanceOf(Date);
      expect(message.sentAt).toBeUndefined();
      expect(message.errorMessage).toBeUndefined();
    });

    it('should create message with custom values', () => {
      const createdAt = new Date('2023-01-01');
      const sentAt = new Date('2023-01-02');
      const errorMessage = 'Test error';

      const message = BirthdayMessage.create(
        createValidMessageData({
          status: 'failed',
          attemptCount: 2,
          createdAt,
          sentAt,
          errorMessage,
        })
      );

      expect(message.status).toBe('failed');
      expect(message.attemptCount).toBe(2);
      expect(message.createdAt).toBe(createdAt);
      expect(message.sentAt).toBe(sentAt);
      expect(message.errorMessage).toBe(errorMessage);
    });

    it('should throw error for empty message ID', () => {
      expect(() => {
        BirthdayMessage.create(createValidMessageData({ id: '' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for whitespace-only message ID', () => {
      expect(() => {
        BirthdayMessage.create(createValidMessageData({ id: '   ' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for empty user ID', () => {
      expect(() => {
        BirthdayMessage.create(createValidMessageData({ userId: '' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for empty message content', () => {
      expect(() => {
        BirthdayMessage.create(createValidMessageData({ message: '' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for whitespace-only message content', () => {
      expect(() => {
        BirthdayMessage.create(createValidMessageData({ message: '   ' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for invalid scheduled date', () => {
      expect(() => {
        BirthdayMessage.create(createValidMessageData({ scheduledAt: new Date('invalid') }));
      }).toThrow(ValidationError);
    });

    it('should throw error for invalid status', () => {
      expect(() => {
        BirthdayMessage.create(createValidMessageData({ status: 'invalid' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for negative attempt count', () => {
      expect(() => {
        BirthdayMessage.create(createValidMessageData({ attemptCount: -1 }));
      }).toThrow(ValidationError);
    });

    it('should throw error for attempt count exceeding maximum', () => {
      expect(() => {
        BirthdayMessage.create(createValidMessageData({ attemptCount: 4 })); // MAX_RETRY_ATTEMPTS is 3
      }).toThrow(ValidationError);
    });

    it('should throw error for sent message without sentAt', () => {
      expect(() => {
        BirthdayMessage.create(
          createValidMessageData({
            status: 'sent',
            sentAt: undefined,
          })
        );
      }).toThrow(ValidationError);
    });

    it('should throw error for failed message without error message', () => {
      expect(() => {
        BirthdayMessage.create(
          createValidMessageData({
            status: 'failed',
            errorMessage: undefined,
          })
        );
      }).toThrow(ValidationError);
    });

    it('should throw error for failed message with empty error message', () => {
      expect(() => {
        BirthdayMessage.create(
          createValidMessageData({
            status: 'failed',
            errorMessage: '   ',
          })
        );
      }).toThrow(ValidationError);
    });
  });
});
