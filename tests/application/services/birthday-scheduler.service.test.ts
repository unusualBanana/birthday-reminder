import { BirthdaySchedulerService } from '@/application';
import type { EventBirthdaySchedulerService } from '@/application/services/event-birthday-scheduler.service';

describe('BirthdaySchedulerService Application Logic', () => {
  let schedulerService: BirthdaySchedulerService;
  let mockEventBirthdayScheduler: {
    processBirthdayEvents: jest.Mock;
    cleanupFailedEvents: jest.Mock;
    onUserCreated: jest.Mock;
    onUserUpdated: jest.Mock;
    onUserDeleted: jest.Mock;
    getEventStatistics: jest.Mock;
    getScheduledEvents: jest.Mock;
  };

  beforeEach(() => {
    mockEventBirthdayScheduler = {
      processBirthdayEvents: jest.fn().mockResolvedValue(undefined),
      cleanupFailedEvents: jest.fn().mockResolvedValue(undefined),
      onUserCreated: jest.fn().mockResolvedValue(undefined),
      onUserUpdated: jest.fn().mockResolvedValue(undefined),
      onUserDeleted: jest.fn().mockResolvedValue(undefined),
      getEventStatistics: jest
        .fn()
        .mockResolvedValue({ total: 0, scheduled: 0, processing: 0, completed: 0, failed: 0 }),
      getScheduledEvents: jest.fn().mockResolvedValue([]),
    };

    schedulerService = new BirthdaySchedulerService(
      mockEventBirthdayScheduler as unknown as EventBirthdaySchedulerService
    );
  });

  describe('processBirthdayReminders', () => {
    it('should delegate to event birthday scheduler', async () => {
      await schedulerService.processBirthdayReminders();

      expect(mockEventBirthdayScheduler.processBirthdayEvents).toHaveBeenCalledTimes(1);
    });

    it('should handle errors gracefully', async () => {
      const error = new Error('Event processing failed');
      mockEventBirthdayScheduler.processBirthdayEvents.mockRejectedValue(error);

      await expect(schedulerService.processBirthdayReminders()).rejects.toThrow(
        'Event processing failed'
      );
    });
  });

  describe('processRecovery', () => {
    it('should delegate to event birthday scheduler cleanup', async () => {
      await schedulerService.processRecovery();

      expect(mockEventBirthdayScheduler.cleanupFailedEvents).toHaveBeenCalledTimes(1);
    });

    it('should handle cleanup errors gracefully', async () => {
      const error = new Error('Cleanup failed');
      mockEventBirthdayScheduler.cleanupFailedEvents.mockRejectedValue(error);

      await expect(schedulerService.processRecovery()).rejects.toThrow('Cleanup failed');
    });
  });
});
