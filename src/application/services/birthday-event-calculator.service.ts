import { BirthdayEvent } from '@/domain/entities/birthday-event.entity';
import type { User } from '@/domain/entities/user.entity';
import { isLeapYear } from 'date-fns';
import { fromZonedTime, toZonedTime } from 'date-fns-tz';

export class BirthdayEventCalculatorService {
  private readonly idGenerator: () => string;

  constructor(idGenerator: () => string = () => crypto.randomUUID()) {
    this.idGenerator = idGenerator;
  }

  calculateNextBirthdayEvent(user: User): BirthdayEvent {
    const nextBirthdayAt = this.calculateBirthdayMomentInUTC(user.birthday, user.timezone);

    return BirthdayEvent.createForUser(
      this.idGenerator(),
      user.id,
      user.firstName,
      user.lastName,
      user.timezone,
      nextBirthdayAt
    );
  }

  calculateBirthdayMomentInUTC(birthday: Date, timezone: string): Date {
    const currentYear = new Date().getFullYear();
    let targetYear = currentYear;

    // Get this year's birthday in the user's timezone
    let birthdayThisYear = this.createBirthdayInTimezone(birthday, targetYear, timezone);

    // Set time to 9 AM for comparison
    birthdayThisYear.setHours(9, 0, 0, 0);

    // If 9 AM on birthday has already passed this year, use next year
    const nowInTimezone = toZonedTime(new Date(), timezone);
    if (birthdayThisYear <= nowInTimezone) {
      targetYear = currentYear + 1;
      birthdayThisYear = this.createBirthdayInTimezone(birthday, targetYear, timezone);
      birthdayThisYear.setHours(9, 0, 0, 0);
    }

    // Convert to UTC
    return fromZonedTime(birthdayThisYear, timezone);
  }

  handleLeapYearBirthdays(birthday: Date, targetYear: number): Date {
    const month = birthday.getMonth();
    const day = birthday.getDate();

    // If birthday is Feb 29 and target year is not a leap year, use Feb 28
    if (month === 1 && day === 29 && !isLeapYear(new Date(targetYear, 0, 1))) {
      return new Date(targetYear, 1, 28); // February 28
    }

    return new Date(targetYear, month, day);
  }

  calculateNextYearBirthdayEvent(currentEvent: BirthdayEvent): BirthdayEvent {
    // Parse the user's birthday from the current event
    // Since we don't store the original birthday, we'll derive it from the timezone info
    const currentBirthdayInTimezone = toZonedTime(
      currentEvent.nextBirthdayAt,
      currentEvent.userTimezone
    );

    // Create a birthday date (without the 9 AM time)
    const birthdayDate = new Date(
      1990, // Using 1990 as a placeholder year since we only need month/day
      currentBirthdayInTimezone.getMonth(),
      currentBirthdayInTimezone.getDate()
    );

    // Calculate next year's birthday
    const nextBirthdayAt = this.calculateBirthdayMomentInUTC(
      birthdayDate,
      currentEvent.userTimezone
    );

    return BirthdayEvent.createForUser(
      this.idGenerator(),
      currentEvent.userId,
      currentEvent.userFirstName,
      currentEvent.userLastName,
      currentEvent.userTimezone,
      nextBirthdayAt
    );
  }

  hasBirthdayOccurredThisYear(birthday: Date, timezone: string): boolean {
    const currentYear = new Date().getFullYear();
    const birthdayThisYear = this.createBirthdayInTimezone(birthday, currentYear, timezone);

    // Set to 9 AM for proper comparison
    birthdayThisYear.setHours(9, 0, 0, 0);

    const nowInTimezone = toZonedTime(new Date(), timezone);

    return birthdayThisYear <= nowInTimezone;
  }

  getNextBirthdayInTimezone(birthday: Date, timezone: string): Date {
    const currentYear = new Date().getFullYear();
    let targetYear = currentYear;

    // Get this year's birthday
    let birthdayThisYear = this.createBirthdayInTimezone(birthday, targetYear, timezone);

    // If birthday has already passed this year, use next year
    if (this.hasBirthdayOccurredThisYear(birthday, timezone)) {
      targetYear = currentYear + 1;
      birthdayThisYear = this.createBirthdayInTimezone(birthday, targetYear, timezone);
    }

    return birthdayThisYear;
  }

  getDaysUntilNextBirthday(birthday: Date, timezone: string): number {
    const nextBirthday = this.getNextBirthdayInTimezone(birthday, timezone);
    const nowInTimezone = toZonedTime(new Date(), timezone);

    const diffInMs = nextBirthday.getTime() - nowInTimezone.getTime();
    return Math.ceil(diffInMs / (1000 * 60 * 60 * 24));
  }

  private createBirthdayInTimezone(birthday: Date, year: number, _timezone: string): Date {
    const adjustedBirthday = this.handleLeapYearBirthdays(birthday, year);

    // Create date in the specified timezone
    const birthdayInTimezone = new Date(
      year,
      adjustedBirthday.getMonth(),
      adjustedBirthday.getDate()
    );

    return birthdayInTimezone;
  }

  isValidTimezone(timezone: string): boolean {
    if (!timezone || typeof timezone !== 'string' || timezone.trim() === '') {
      return false;
    }

    try {
      // Test timezone by creating a date in it
      const testDate = new Date();
      toZonedTime(testDate, timezone);
      return true;
    } catch {
      return false;
    }
  }
}
