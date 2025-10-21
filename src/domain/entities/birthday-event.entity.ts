import { z } from 'zod';

export type BirthdayEventStatus = 'scheduled' | 'processing' | 'completed' | 'failed';

export const CreateBirthdayEventSchema = z.object({
  id: z.string().min(1, 'Event ID is required'),
  userId: z.string().min(1, 'User ID is required'),
  userFirstName: z.string().min(1, 'User first name is required').max(50, 'First name too long'),
  userLastName: z.string().min(1, 'User last name is required').max(50, 'Last name too long'),
  userTimezone: z.string().min(1, 'User timezone is required'),
  nextBirthdayAt: z.date(),
  status: z.enum(['scheduled', 'processing', 'completed', 'failed']).default('scheduled'),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
});

export type CreateBirthdayEventData = z.infer<typeof CreateBirthdayEventSchema>;

export class BirthdayEvent {
  public readonly id: string;
  public readonly userId: string;
  public readonly userFirstName: string;
  public readonly userLastName: string;
  public readonly userTimezone: string;
  public readonly nextBirthdayAt: Date;
  public readonly status: BirthdayEventStatus;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(data: CreateBirthdayEventData) {
    const validated = CreateBirthdayEventSchema.parse(data);

    this.id = validated.id;
    this.userId = validated.userId;
    this.userFirstName = validated.userFirstName;
    this.userLastName = validated.userLastName;
    this.userTimezone = validated.userTimezone;
    this.nextBirthdayAt = validated.nextBirthdayAt;
    this.status = validated.status;
    this.createdAt = validated.createdAt;
    this.updatedAt = validated.updatedAt;

    // Business rule validation
    this.validateBusinessRules();
  }

  static createForUser(
    eventId: string,
    userId: string,
    firstName: string,
    lastName: string,
    timezone: string,
    nextBirthdayAt: Date
  ): BirthdayEvent {
    return new BirthdayEvent({
      id: eventId,
      userId,
      userFirstName: firstName,
      userLastName: lastName,
      userTimezone: timezone,
      nextBirthdayAt,
      status: 'scheduled',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  isDueForProcessing(currentTime: Date = new Date()): boolean {
    if (this.status !== 'scheduled') {
      return false;
    }
    return currentTime >= this.nextBirthdayAt;
  }

  canBeProcessed(): boolean {
    return this.status === 'scheduled';
  }

  markAsProcessing(): BirthdayEvent {
    if (this.status !== 'scheduled') {
      throw new Error(`Cannot mark event as processing. Current status: ${this.status}`);
    }

    return new BirthdayEvent({
      ...this.toPlainObject(),
      status: 'processing',
      updatedAt: new Date(),
    });
  }

  /**
   * Mark event as completed
   */
  markAsCompleted(): BirthdayEvent {
    if (this.status !== 'processing') {
      throw new Error(`Cannot mark event as completed. Current status: ${this.status}`);
    }

    return new BirthdayEvent({
      ...this.toPlainObject(),
      status: 'completed',
      updatedAt: new Date(),
    });
  }

  markAsFailed(): BirthdayEvent {
    if (this.status !== 'processing') {
      throw new Error(`Cannot mark event as failed. Current status: ${this.status}`);
    }

    return new BirthdayEvent({
      ...this.toPlainObject(),
      status: 'failed',
      updatedAt: new Date(),
    });
  }

  getUserFullName(): string {
    return `${this.userFirstName} ${this.userLastName}`;
  }

  getTimeUntilProcessing(currentTime: Date = new Date()): number {
    return this.nextBirthdayAt.getTime() - currentTime.getTime();
  }

  isOverdue(currentTime: Date = new Date()): boolean {
    if (this.status !== 'scheduled') {
      return false;
    }
    const overdueThreshold = 60 * 60 * 1000;
    return currentTime.getTime() - this.nextBirthdayAt.getTime() > overdueThreshold;
  }
  toPlainObject(): CreateBirthdayEventData {
    return {
      id: this.id,
      userId: this.userId,
      userFirstName: this.userFirstName,
      userLastName: this.userLastName,
      userTimezone: this.userTimezone,
      nextBirthdayAt: this.nextBirthdayAt,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  private validateBusinessRules(): void {
    const now = new Date();
    const minValidTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    if (this.nextBirthdayAt < minValidTime) {
      throw new Error('Birthday event cannot be scheduled more than 24 hours in the past');
    }

    if (!this.userTimezone.includes('/') && this.userTimezone !== 'UTC') {
      throw new Error('User timezone must be in a valid format (e.g., "America/New_York")');
    }
  }
}
