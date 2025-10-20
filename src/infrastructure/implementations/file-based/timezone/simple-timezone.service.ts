import type { TimezoneServiceInterface } from '@/application';

/**
 * Simple timezone service supporting 10 major timezones
 * No complex IANA database - just essential timezone mappings
 */
export class SimpleTimezoneService implements TimezoneServiceInterface {
  private readonly timezoneOffsets = new Map<string, number>([
    ['UTC', 0],
    ['America/New_York', -5], // EST (ignoring DST for simplicity)
    ['America/Los_Angeles', -8], // PST
    ['Europe/London', 0], // GMT
    ['Europe/Paris', 1], // CET
    ['Asia/Tokyo', 9], // JST
    ['Asia/Shanghai', 8], // CST
    ['Australia/Sydney', 10], // AEST
    ['Asia/Kolkata', 5.5], // IST
    ['America/Sao_Paulo', -3], // BRT
  ]);

  isValidTimezone(timezone: string): boolean {
    return this.timezoneOffsets.has(timezone);
  }

  getCurrentTimeInTimezone(timezone: string): Date {
    if (!this.isValidTimezone(timezone)) {
      throw new Error(
        `Unsupported timezone: ${timezone}. Supported: ${Array.from(this.timezoneOffsets.keys()).join(', ')}`
      );
    }

    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const offset = this.timezoneOffsets.get(timezone)!;
    const targetTime = new Date(utc + offset * 3600000);

    return targetTime;
  }

  isTime9AMInTimezone(timezone: string): boolean {
    if (!this.isValidTimezone(timezone)) {
      throw new Error(`Unsupported timezone: ${timezone}`);
    }

    const currentTime = this.getCurrentTimeInTimezone(timezone);
    const hour = currentTime.getHours();

    // Check if current time is 9 AM (between 9:00 and 9:59)
    return hour === 9;
  }

  getActiveTimezones(): string[] {
    // Return all supported timezones as "active" for simplicity
    return Array.from(this.timezoneOffsets.keys());
  }
}
