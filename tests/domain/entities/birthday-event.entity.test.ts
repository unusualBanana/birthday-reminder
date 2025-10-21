import {
  BirthdayEvent,
  type CreateBirthdayEventData,
} from '@/domain/entities/birthday-event.entity';

describe('BirthdayEvent', () => {
  const mockEventId = 'event-123';
  const mockUserId = 'user-123';
  const mockFirstName = 'John';
  const mockLastName = 'Doe';
  const mockTimezone = 'America/New_York';
  // Use a future date to avoid business rule validation errors
  const mockNextBirthdayAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

  const createMockEventData = (
    overrides: Partial<CreateBirthdayEventData> = {}
  ): CreateBirthdayEventData => ({
    id: mockEventId,
    userId: mockUserId,
    userFirstName: mockFirstName,
    userLastName: mockLastName,
    userTimezone: mockTimezone,
    nextBirthdayAt: mockNextBirthdayAt,
    status: 'scheduled',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  describe('creation', () => {
    it('should create a valid birthday event', () => {
      const event = new BirthdayEvent(createMockEventData());

      expect(event.userId).toBe(mockUserId);
      expect(event.userTimezone).toBe(mockTimezone);
      expect(event.nextBirthdayAt).toEqual(mockNextBirthdayAt);
      expect(event.status).toBe('scheduled');
      expect(event.id).toBe(mockEventId);
      expect(event.userFirstName).toBe(mockFirstName);
      expect(event.userLastName).toBe(mockLastName);
      expect(event.createdAt).toBeInstanceOf(Date);
      expect(event.updatedAt).toBeInstanceOf(Date);
    });

    it('should create events with static factory method', () => {
      const event = BirthdayEvent.createForUser(
        mockEventId,
        mockUserId,
        mockFirstName,
        mockLastName,
        mockTimezone,
        mockNextBirthdayAt
      );

      expect(event.userId).toBe(mockUserId);
      expect(event.userTimezone).toBe(mockTimezone);
      expect(event.nextBirthdayAt).toEqual(mockNextBirthdayAt);
      expect(event.status).toBe('scheduled');
      expect(event.id).toBe(mockEventId);
    });

    it('should set initial timestamps correctly', () => {
      const beforeCreation = new Date();
      const event = new BirthdayEvent(createMockEventData());
      const afterCreation = new Date();

      expect(event.createdAt.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
      expect(event.createdAt.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
      expect(event.updatedAt).toEqual(event.createdAt);
    });
  });

  describe('validation', () => {
    it('should reject empty user ID', () => {
      expect(() => new BirthdayEvent(createMockEventData({ userId: '' }))).toThrow(
        'User ID is required'
      );
    });

    it('should reject empty first name', () => {
      expect(() => new BirthdayEvent(createMockEventData({ userFirstName: '' }))).toThrow(
        'User first name is required'
      );
    });

    it('should reject empty last name', () => {
      expect(() => new BirthdayEvent(createMockEventData({ userLastName: '' }))).toThrow(
        'User last name is required'
      );
    });

    it('should reject empty timezone', () => {
      expect(() => new BirthdayEvent(createMockEventData({ userTimezone: '' }))).toThrow(
        'User timezone is required'
      );
    });

    it('should reject invalid timezone format', () => {
      expect(() => new BirthdayEvent(createMockEventData({ userTimezone: 'EST' }))).toThrow(
        'User timezone must be in a valid format'
      );
    });

    it('should reject dates too far in the past', () => {
      const tooOldDate = new Date(Date.now() - 25 * 60 * 60 * 1000); // 25 hours ago
      expect(() => new BirthdayEvent(createMockEventData({ nextBirthdayAt: tooOldDate }))).toThrow(
        'Birthday event cannot be scheduled more than 24 hours in the past'
      );
    });

    it('should accept valid timezone strings', () => {
      const validTimezones = [
        'America/New_York',
        'Europe/London',
        'Asia/Tokyo',
        'Australia/Sydney',
        'UTC',
      ];

      validTimezones.forEach(timezone => {
        expect(
          () => new BirthdayEvent(createMockEventData({ userTimezone: timezone }))
        ).not.toThrow();
      });
    });

    it('should accept dates within valid range', () => {
      const nearFutureDate = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      const recentDate = new Date(Date.now() - 23 * 60 * 60 * 1000); // 23 hours ago

      expect(
        () => new BirthdayEvent(createMockEventData({ nextBirthdayAt: nearFutureDate }))
      ).not.toThrow();
      expect(
        () => new BirthdayEvent(createMockEventData({ nextBirthdayAt: recentDate }))
      ).not.toThrow();
    });
  });

  describe('status transitions', () => {
    let event: BirthdayEvent;

    beforeEach(() => {
      event = new BirthdayEvent(createMockEventData());
    });

    it('should start with scheduled status', () => {
      expect(event.status).toBe('scheduled');
    });

    it('should transition from scheduled to processing', () => {
      const beforeUpdate = new Date();
      const processingEvent = event.markAsProcessing();
      const afterUpdate = new Date();

      expect(processingEvent.status).toBe('processing');
      expect(processingEvent.updatedAt.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
      expect(processingEvent.updatedAt.getTime()).toBeLessThanOrEqual(afterUpdate.getTime());
      expect(processingEvent.id).toBe(event.id); // Same ID
      expect(processingEvent).not.toBe(event); // New instance
    });

    it('should transition from processing to completed', () => {
      const processingEvent = event.markAsProcessing();
      const beforeUpdate = new Date();
      const completedEvent = processingEvent.markAsCompleted();
      const afterUpdate = new Date();

      expect(completedEvent.status).toBe('completed');
      expect(completedEvent.updatedAt.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
      expect(completedEvent.updatedAt.getTime()).toBeLessThanOrEqual(afterUpdate.getTime());
    });

    it('should transition from processing to failed', () => {
      const processingEvent = event.markAsProcessing();
      const beforeUpdate = new Date();
      const failedEvent = processingEvent.markAsFailed();
      const afterUpdate = new Date();

      expect(failedEvent.status).toBe('failed');
      expect(failedEvent.updatedAt.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
      expect(failedEvent.updatedAt.getTime()).toBeLessThanOrEqual(afterUpdate.getTime());
    });

    it('should not allow processing from completed status', () => {
      const processingEvent = event.markAsProcessing();
      const completedEvent = processingEvent.markAsCompleted();

      expect(() => completedEvent.markAsProcessing()).toThrow(
        'Cannot mark event as processing. Current status: completed'
      );
    });

    it('should not allow completing from scheduled status', () => {
      expect(() => event.markAsCompleted()).toThrow(
        'Cannot mark event as completed. Current status: scheduled'
      );
    });

    it('should not allow failing from scheduled status', () => {
      expect(() => event.markAsFailed()).toThrow(
        'Cannot mark event as failed. Current status: scheduled'
      );
    });
  });

  describe('due checking', () => {
    it('should detect event is due when birthday date has passed', () => {
      const pastDate = new Date(Date.now() - 60 * 60 * 1000); // 1 hour ago - still within 24 hour limit
      const event = new BirthdayEvent(createMockEventData({ nextBirthdayAt: pastDate }));
      const currentTime = new Date();

      expect(event.isDueForProcessing(currentTime)).toBe(true);
    });

    it('should detect event is not due when birthday date is in future', () => {
      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000); // 1 day from now
      const event = new BirthdayEvent(createMockEventData({ nextBirthdayAt: futureDate }));
      const currentTime = new Date();

      expect(event.isDueForProcessing(currentTime)).toBe(false);
    });

    it('should detect event is due when birthday date is exactly now', () => {
      const now = new Date();
      const event = new BirthdayEvent(createMockEventData({ nextBirthdayAt: now }));

      expect(event.isDueForProcessing(now)).toBe(true);
    });

    it('should not be due if status is not scheduled', () => {
      const pastDate = new Date(Date.now() - 60 * 60 * 1000); // 1 hour ago
      const event = new BirthdayEvent(
        createMockEventData({
          nextBirthdayAt: pastDate,
          status: 'completed',
        })
      );

      expect(event.isDueForProcessing()).toBe(false);
    });
  });

  describe('business methods', () => {
    let event: BirthdayEvent;

    beforeEach(() => {
      event = new BirthdayEvent(createMockEventData());
    });

    it('should return full user name', () => {
      expect(event.getUserFullName()).toBe('John Doe');
    });

    it('should calculate time until processing', () => {
      const futureTime = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      const event = new BirthdayEvent(createMockEventData({ nextBirthdayAt: futureTime }));
      const currentTime = new Date();
      const timeUntil = event.getTimeUntilProcessing(currentTime);

      expect(timeUntil).toBeGreaterThan(59 * 60 * 1000); // Almost 1 hour
      expect(timeUntil).toBeLessThan(61 * 60 * 1000); // Just over 1 hour
    });

    it('should detect overdue events', () => {
      const futureTime = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      const event = new BirthdayEvent(createMockEventData({ nextBirthdayAt: futureTime }));
      const currentTime = new Date(futureTime.getTime() + 2 * 60 * 60 * 1000); // 2 hours after event time

      expect(event.isOverdue(currentTime)).toBe(true);
    });

    it('should not consider recent events as overdue', () => {
      const futureTime = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      const event = new BirthdayEvent(createMockEventData({ nextBirthdayAt: futureTime }));
      const currentTime = new Date(futureTime.getTime() + 30 * 60 * 1000); // 30 minutes after event time

      expect(event.isOverdue(currentTime)).toBe(false);
    });

    it('should not consider non-scheduled events as overdue', () => {
      const processingEvent = event.markAsProcessing();
      const currentTime = new Date(mockNextBirthdayAt.getTime() + 2 * 60 * 60 * 1000); // 2 hours after

      expect(processingEvent.isOverdue(currentTime)).toBe(false);
    });

    it('should check if event can be processed', () => {
      expect(event.canBeProcessed()).toBe(true);

      const processingEvent = event.markAsProcessing();
      expect(processingEvent.canBeProcessed()).toBe(false);

      const completedEvent = processingEvent.markAsCompleted();
      expect(completedEvent.canBeProcessed()).toBe(false);
    });
  });

  describe('serialization', () => {
    it('should convert to plain object correctly', () => {
      const event = new BirthdayEvent(createMockEventData());
      const plainObject = event.toPlainObject();

      expect(plainObject).toMatchObject({
        id: mockEventId,
        userId: mockUserId,
        userFirstName: mockFirstName,
        userLastName: mockLastName,
        userTimezone: mockTimezone,
        nextBirthdayAt: mockNextBirthdayAt,
        status: 'scheduled',
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
      });
    });

    it('should maintain data integrity through serialization', () => {
      const originalEvent = new BirthdayEvent(createMockEventData());
      const plainObject = originalEvent.toPlainObject();
      const restoredEvent = new BirthdayEvent(plainObject);

      expect(restoredEvent.id).toBe(originalEvent.id);
      expect(restoredEvent.userId).toBe(originalEvent.userId);
      expect(restoredEvent.userFirstName).toBe(originalEvent.userFirstName);
      expect(restoredEvent.userLastName).toBe(originalEvent.userLastName);
      expect(restoredEvent.userTimezone).toBe(originalEvent.userTimezone);
      expect(restoredEvent.nextBirthdayAt).toEqual(originalEvent.nextBirthdayAt);
      expect(restoredEvent.status).toBe(originalEvent.status);
      expect(restoredEvent.createdAt).toEqual(originalEvent.createdAt);
      expect(restoredEvent.updatedAt).toEqual(originalEvent.updatedAt);
    });
  });

  describe('edge cases', () => {
    it('should handle leap year dates correctly', () => {
      const futureLeapYearDate = new Date(2028, 1, 29, 12, 0, 0); // Feb 29, 2028
      const leapYearEvent = new BirthdayEvent(
        createMockEventData({
          nextBirthdayAt: futureLeapYearDate,
        })
      );

      expect(leapYearEvent.nextBirthdayAt.getDate()).toBe(29);
      expect(leapYearEvent.nextBirthdayAt.getMonth()).toBe(1); // February
    });

    it('should handle timezone edge cases', () => {
      const edgeTimezones = [
        'Pacific/Kiritimati', // UTC+14
        'Pacific/Niue', // UTC-11
        'UTC',
      ];

      edgeTimezones.forEach(timezone => {
        const event = new BirthdayEvent(createMockEventData({ userTimezone: timezone }));
        expect(event.userTimezone).toBe(timezone);
      });
    });

    it('should handle very long names', () => {
      const longFirstName = 'A'.repeat(50);
      const longLastName = 'B'.repeat(50);
      const event = new BirthdayEvent(
        createMockEventData({
          userFirstName: longFirstName,
          userLastName: longLastName,
        })
      );

      expect(event.userFirstName).toBe(longFirstName);
      expect(event.userLastName).toBe(longLastName);
      expect(event.getUserFullName()).toBe(`${longFirstName} ${longLastName}`);
    });

    it('should reject names that are too long', () => {
      const tooLongName = 'A'.repeat(51);

      expect(() => new BirthdayEvent(createMockEventData({ userFirstName: tooLongName }))).toThrow(
        'First name too long'
      );

      expect(() => new BirthdayEvent(createMockEventData({ userLastName: tooLongName }))).toThrow(
        'Last name too long'
      );
    });

    it('should handle dates at year boundaries', () => {
      const futureYear = new Date().getFullYear() + 1;
      const yearBoundaryDates = [
        new Date(`${futureYear}-12-31T23:59:59.999Z`),
        new Date(`${futureYear + 1}-01-01T00:00:00.000Z`),
        new Date(`${futureYear + 1}-12-31T23:59:59.999Z`),
      ];

      yearBoundaryDates.forEach(date => {
        const event = new BirthdayEvent(createMockEventData({ nextBirthdayAt: date }));
        expect(event.nextBirthdayAt).toEqual(date);
      });
    });

    it('should handle all valid status values', () => {
      const statuses: Array<'scheduled' | 'processing' | 'completed' | 'failed'> = [
        'scheduled',
        'processing',
        'completed',
        'failed',
      ];

      statuses.forEach(status => {
        const event = new BirthdayEvent(createMockEventData({ status }));
        expect(event.status).toBe(status);
      });
    });
  });
});
