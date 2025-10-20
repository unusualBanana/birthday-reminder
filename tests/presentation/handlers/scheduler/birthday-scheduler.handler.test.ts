/**
 * Unit Tests for Birthday Scheduler Handler
 */
import { handler as birthdaySchedulerHandler } from '@/presentation/lambda/handlers/scheduler/birthday-scheduler';

// Mock console methods to avoid noise in tests
const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

// Mock the factory for controlled testing
jest.mock('@/infrastructure/factory', () => ({
  getProvider: jest.fn(() => ({
    getBirthdaySchedulerService: () => ({
      processBirthdayReminders: jest.fn().mockResolvedValue(undefined),
      processFailedDeliveries: jest.fn().mockResolvedValue(undefined),
    }),
  })),
}));

describe('Birthday Scheduler Handler', () => {
  const mockScheduleService = {
    processBirthdayReminders: jest.fn(),
    processRecovery: jest.fn(),
  };

  const mockProvider = {
    getBirthdaySchedulerService: () => mockScheduleService,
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

  const createEventBridgeEvent = () => ({
    id: 'test-event-id',
    'detail-type': 'Scheduled Event' as const,
    source: 'aws.events',
    account: '123456789012',
    time: '2025-01-15T10:00:00Z',
    region: 'us-east-1',
    detail: {} as Record<string, unknown>,
    resources: ['arn:aws:events:us-east-1:123456789012:rule/birthday-scheduler'],
    version: '0',
  });

  it('should process birthday reminders successfully', async () => {
    mockScheduleService.processBirthdayReminders.mockResolvedValue(undefined);
    mockScheduleService.processRecovery.mockResolvedValue(undefined);

    const event = createEventBridgeEvent();
    await birthdaySchedulerHandler(event);

    expect(mockScheduleService.processBirthdayReminders).toHaveBeenCalledTimes(1);
    expect(mockScheduleService.processRecovery).toHaveBeenCalledTimes(1);

    // Verify console logs
    expect(consoleSpy).toHaveBeenCalledWith('Birthday scheduler triggered', expect.any(Object));
    expect(consoleSpy).toHaveBeenCalledWith('Processing birthday reminders...');
    expect(consoleSpy).toHaveBeenCalledWith('Processing recovery for failed messages...');
    expect(consoleSpy).toHaveBeenCalledWith('Birthday scheduler completed successfully');
  });

  it('should handle birthday reminder processing errors', async () => {
    const error = new Error('Database connection failed');
    mockScheduleService.processBirthdayReminders.mockRejectedValue(error);

    const event = createEventBridgeEvent();

    // Expect the handler to throw the error
    await expect(birthdaySchedulerHandler(event)).rejects.toThrow(error);

    expect(mockScheduleService.processBirthdayReminders).toHaveBeenCalledTimes(1);
    expect(consoleErrorSpy).toHaveBeenCalledWith('Birthday scheduler failed', error);
  });

  it('should handle recovery processing errors', async () => {
    mockScheduleService.processBirthdayReminders.mockResolvedValue(undefined);

    const error = new Error('Recovery service unavailable');
    mockScheduleService.processRecovery.mockRejectedValue(error);

    const event = createEventBridgeEvent();

    // Expect the handler to throw the error
    await expect(birthdaySchedulerHandler(event)).rejects.toThrow(error);

    expect(mockScheduleService.processBirthdayReminders).toHaveBeenCalledTimes(1);
    expect(mockScheduleService.processRecovery).toHaveBeenCalledTimes(1);
    expect(consoleErrorSpy).toHaveBeenCalledWith('Birthday scheduler failed', error);
  });
});
