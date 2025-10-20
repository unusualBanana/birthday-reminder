import {
  BirthdaySchedulerService,
  type MessageQueueInterface,
  type MessageRepositoryInterface,
  type TimezoneServiceInterface,
  type UserRepositoryInterface,
} from '@/application';
import { BirthdayMessage } from '@/domain/entities/birthday-message.entity';
import { User } from '@/domain/entities/user.entity';

describe('BirthdaySchedulerService Application Logic', () => {
  let schedulerService: BirthdaySchedulerService;
  let mockUserRepository: jest.Mocked<UserRepositoryInterface>;
  let mockMessageRepository: jest.Mocked<MessageRepositoryInterface>;
  let mockMessageQueue: jest.Mocked<MessageQueueInterface>;
  let mockTimezoneService: jest.Mocked<TimezoneServiceInterface>;
  let mockIdGenerator: jest.MockedFunction<() => string>;

  beforeEach(() => {
    mockUserRepository = {
      save: jest.fn(),
      findById: jest.fn(),
      findByBirthdayAndTimezone: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    mockMessageRepository = {
      save: jest.fn(),
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findPendingMessages: jest.fn(),
      update: jest.fn(),
    };

    mockMessageQueue = {
      sendMessage: jest.fn(),
    };

    mockTimezoneService = {
      isTime9AMInTimezone: jest.fn(),
      getActiveTimezones: jest.fn(),
      getCurrentTimeInTimezone: jest.fn(),
    };

    mockIdGenerator = jest.fn().mockReturnValue('msg-123');

    schedulerService = new BirthdaySchedulerService(
      mockUserRepository,
      mockMessageRepository,
      mockMessageQueue,
      mockTimezoneService,
      mockIdGenerator
    );
  });

  describe('processBirthdayReminders', () => {
    it('should process birthdays for all active timezones at 9 AM', async () => {
      const activeTimezones = ['America/New_York', 'America/Los_Angeles', 'Europe/London'];
      const users = [
        User.create({
          id: 'user-1',
          firstName: 'John',
          lastName: 'Doe',
          birthday: new Date('1990-10-20'),
          timezone: 'America/New_York',
          createdAt: new Date(),
          updatedAt: new Date(),
          isActive: true,
        }),
      ];

      mockTimezoneService.getActiveTimezones.mockReturnValue(activeTimezones);
      mockTimezoneService.isTime9AMInTimezone.mockImplementation(tz => tz === 'America/New_York');
      mockTimezoneService.getCurrentTimeInTimezone.mockReturnValue(new Date('2025-10-20T09:00:00'));
      mockUserRepository.findByBirthdayAndTimezone.mockResolvedValue(users);
      mockMessageRepository.findByUserId.mockResolvedValue([]);
      mockMessageRepository.save.mockResolvedValue(expect.any(BirthdayMessage));

      await schedulerService.processBirthdayReminders();

      expect(mockTimezoneService.getActiveTimezones).toHaveBeenCalledTimes(1);
      expect(mockTimezoneService.isTime9AMInTimezone).toHaveBeenCalledTimes(3);
      expect(mockTimezoneService.isTime9AMInTimezone).toHaveBeenCalledWith('America/New_York');
      expect(mockTimezoneService.isTime9AMInTimezone).toHaveBeenCalledWith('America/Los_Angeles');
      expect(mockTimezoneService.isTime9AMInTimezone).toHaveBeenCalledWith('Europe/London');

      // Only NY timezone should be processed
      expect(mockUserRepository.findByBirthdayAndTimezone).toHaveBeenCalledTimes(1);
      expect(mockUserRepository.findByBirthdayAndTimezone).toHaveBeenCalledWith(
        10,
        20,
        'America/New_York'
      );
    });

    it('should skip users who already received birthday message today', async () => {
      // Mock current date to be March 15, 2025
      const mockToday = new Date('2025-10-20T09:00:00');
      jest.useFakeTimers();
      jest.setSystemTime(mockToday);

      const user = User.create({
        id: 'user-123',
        firstName: 'John',
        lastName: 'Doe',
        birthday: new Date('1990-10-20'),
        timezone: 'America/New_York',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
      });

      const existingMessage = BirthdayMessage.create({
        id: 'msg-456',
        userId: 'user-123',
        message: 'Test message',
        scheduledAt: new Date('2025-10-20T09:00:00'), // Today
        status: 'sent',
        attemptCount: 0,
        createdAt: new Date(),
        sentAt: new Date(), // Required for sent messages
      });

      mockTimezoneService.getActiveTimezones.mockReturnValue(['America/New_York']);
      mockTimezoneService.isTime9AMInTimezone.mockReturnValue(true);
      mockTimezoneService.getCurrentTimeInTimezone.mockReturnValue(new Date('2025-10-20T09:00:00'));
      mockUserRepository.findByBirthdayAndTimezone.mockResolvedValue([user]);
      mockMessageRepository.findByUserId.mockResolvedValue([existingMessage]);

      await schedulerService.processBirthdayReminders();

      expect(mockMessageRepository.save).not.toHaveBeenCalled();
      expect(mockMessageQueue.sendMessage).not.toHaveBeenCalled();

      jest.useRealTimers();
    });

    it('should create and queue birthday message for eligible user', async () => {
      const user = User.create({
        id: 'user-123',
        firstName: 'John',
        lastName: 'Doe',
        birthday: new Date('1990-10-20'),
        timezone: 'America/New_York',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
      });

      mockTimezoneService.getActiveTimezones.mockReturnValue(['America/New_York']);
      mockTimezoneService.isTime9AMInTimezone.mockReturnValue(true);
      mockTimezoneService.getCurrentTimeInTimezone.mockReturnValue(new Date('2025-10-20T09:00:00'));
      mockUserRepository.findByBirthdayAndTimezone.mockResolvedValue([user]);
      mockMessageRepository.findByUserId.mockResolvedValue([]); // No existing messages
      mockMessageRepository.save.mockResolvedValue(expect.any(BirthdayMessage));

      await schedulerService.processBirthdayReminders();

      expect(mockIdGenerator).toHaveBeenCalledTimes(1);
      expect(mockMessageRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'msg-123',
          userId: 'user-123',
          message: "Hey, John Doe, it's your birthday.",
          status: 'pending',
        })
      );
      expect(mockMessageQueue.sendMessage).toHaveBeenCalledWith({
        messageId: 'msg-123',
        userId: 'user-123',
        type: 'birthday',
      });
    });
  });

  describe('processRecovery', () => {
    it('should re-queue failed messages under max retry limit', async () => {
      const failedMessage = BirthdayMessage.create({
        id: 'msg-456',
        userId: 'user-123',
        message: 'Test message',
        scheduledAt: new Date('2025-10-19T09:00:00'), // Yesterday
        status: 'failed',
        attemptCount: 1, // Under max limit
        createdAt: new Date('2025-10-19'),
        errorMessage: 'Webhook failed',
      });

      const maxRetriesMessage = BirthdayMessage.create({
        id: 'msg-789',
        userId: 'user-456',
        message: 'Test message',
        scheduledAt: new Date('2025-10-19T09:00:00'),
        status: 'failed',
        attemptCount: 3, // At max limit
        createdAt: new Date('2025-10-19'),
        errorMessage: 'Webhook failed',
      });

      mockMessageRepository.findPendingMessages.mockResolvedValue([
        failedMessage,
        maxRetriesMessage,
      ]);

      await schedulerService.processRecovery();

      expect(mockMessageQueue.sendMessage).toHaveBeenCalledTimes(1);
      expect(mockMessageQueue.sendMessage).toHaveBeenCalledWith({
        messageId: 'msg-456',
        userId: 'user-123',
        type: 'birthday',
        isRecovery: true,
      });
    });

    it('should not re-queue messages that have reached max retry attempts', async () => {
      const maxRetriesMessage = BirthdayMessage.create({
        id: 'msg-789',
        userId: 'user-456',
        message: 'Test message',
        scheduledAt: new Date('2025-10-19T09:00:00'),
        status: 'failed',
        attemptCount: 3, // At max limit
        createdAt: new Date('2025-10-19'),
        errorMessage: 'Webhook failed',
      });

      mockMessageRepository.findPendingMessages.mockResolvedValue([maxRetriesMessage]);

      await schedulerService.processRecovery();

      expect(mockMessageQueue.sendMessage).not.toHaveBeenCalled();
    });
  });
});
