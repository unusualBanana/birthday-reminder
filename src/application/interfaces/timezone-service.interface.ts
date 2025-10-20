export interface TimezoneServiceInterface {
  isTime9AMInTimezone(timezone: string): boolean;
  getActiveTimezones(): string[];
  getCurrentTimeInTimezone(timezone: string): Date;
}
