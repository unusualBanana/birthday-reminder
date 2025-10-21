import { BirthdayEventCalculatorService } from '@/application/services/birthday-event-calculator.service';
import { User } from '@/domain/entities/user.entity';

describe('BirthdayEventCalculatorService', () => {
  let service: BirthdayEventCalculatorService;

  beforeEach(() => {
    service = new BirthdayEventCalculatorService();
  });

  const createMockUser = (
    overrides: Partial<{
      id: string;
      firstName: string;
      lastName: string;
      birthday: Date;
      timezone: string;
    }> = {}
  ): User => {
    return new User({
      id: 'user-123',
      firstName: 'John',
      lastName: 'Doe',
      birthday: new Date('1990-06-15'), // June 15, 1990
      timezone: 'America/New_York',
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      ...overrides,
    });
  };

  describe('calculateNextBirthdayEvent', () => {
    it('should create birthday event for user', () => {
      const mockUser = createMockUser();
      const event = service.calculateNextBirthdayEvent(mockUser);

      expect(event.userId).toBe(mockUser.id);
      expect(event.userFirstName).toBe(mockUser.firstName);
      expect(event.userLastName).toBe(mockUser.lastName);
      expect(event.userTimezone).toBe(mockUser.timezone);
      expect(event.status).toBe('scheduled');
      expect(event.id).toBeDefined();
      expect(event.nextBirthdayAt).toBeInstanceOf(Date);
    });

    it('should generate unique event IDs', () => {
      const mockUser = createMockUser();
      const event1 = service.calculateNextBirthdayEvent(mockUser);
      const event2 = service.calculateNextBirthdayEvent(mockUser);

      expect(event1.id).not.toBe(event2.id);
    });

    it('should handle leap year user birthday', () => {
      const leapYearUser = createMockUser({
        birthday: new Date('1988-02-29'), // Leap year birthday
        timezone: 'UTC',
      });

      const event = service.calculateNextBirthdayEvent(leapYearUser);

      expect(event.nextBirthdayAt).toBeInstanceOf(Date);
      // If current year is not a leap year, should adjust to Feb 28
      const month = event.nextBirthdayAt.getMonth();
      const day = event.nextBirthdayAt.getDate();

      expect(month).toBe(1); // February (0-indexed)
      expect([28, 29]).toContain(day); // Either Feb 28 or 29 depending on leap year
    });
  });

  describe('calculateBirthdayMomentInUTC', () => {
    it('should calculate next birthday moment in UTC', () => {
      const birthday = new Date('1990-06-15');
      const timezone = 'America/New_York';

      const moment = service.calculateBirthdayMomentInUTC(birthday, timezone);

      expect(moment).toBeInstanceOf(Date);
      expect(moment.getMonth()).toBe(5); // June (0-indexed)
      expect(moment.getDate()).toBe(15);
    });
  });

  describe('handleLeapYearBirthdays', () => {
    it('should handle leap year birthday in leap year', () => {
      const leapYearBirthday = new Date(1988, 1, 29); // Feb 29, 1988 (using month index 1 for February)
      const leapYear = 2024; // 2024 is a leap year

      const adjusted = service.handleLeapYearBirthdays(leapYearBirthday, leapYear);

      expect(adjusted.getFullYear()).toBe(leapYear);
      expect(adjusted.getMonth()).toBe(1); // February
      expect(adjusted.getDate()).toBe(29);
    });

    it('should adjust leap year birthday in non-leap year', () => {
      const leapYearBirthday = new Date('1988-02-29');
      const nonLeapYear = 2023; // 2023 is not a leap year

      const adjusted = service.handleLeapYearBirthdays(leapYearBirthday, nonLeapYear);

      expect(adjusted.getFullYear()).toBe(nonLeapYear);
      expect(adjusted.getMonth()).toBe(1); // February
      expect(adjusted.getDate()).toBe(28); // Adjusted to Feb 28
    });
  });

  describe('isValidTimezone', () => {
    it('should validate correct timezones', () => {
      const validTimezones = [
        'UTC',
        'America/New_York',
        'Europe/London',
        'Asia/Tokyo',
        'Australia/Sydney',
      ];

      validTimezones.forEach(timezone => {
        expect(service.isValidTimezone(timezone)).toBe(true);
      });
    });

    it('should reject invalid timezones', () => {
      const invalidInputs = [
        null,
        undefined,
        '',
        '   ', // whitespace only
      ];

      invalidInputs.forEach(input => {
        expect(service.isValidTimezone(input as unknown as string)).toBe(false);
      });
    });
  });
});
