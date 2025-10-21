import {
  BirthdayMessageSchema,
  type BirthdayMessageType,
  type MessageStatus,
} from '@/domain/schemas/birthday-message.schema';
import { DOMAIN_CONSTANTS, ValidationError } from '@/domain/types';
import { ZodError } from 'zod';

export class BirthdayMessage {
  public readonly id: string;
  public readonly userId: string;
  public readonly message: string;
  public readonly scheduledAt: Date;
  public readonly status: MessageStatus;
  public readonly attemptCount: number;
  public readonly createdAt: Date;
  public readonly sentAt: Date | undefined;
  public readonly errorMessage: string | undefined;

  constructor(data: BirthdayMessageType) {
    const validated = BirthdayMessageSchema.parse(data);

    this.id = validated.id;
    this.userId = validated.userId;
    this.message = validated.message;
    this.scheduledAt = validated.scheduledAt;
    this.status = validated.status;
    this.attemptCount = validated.attemptCount;
    this.createdAt = validated.createdAt;
    this.sentAt = validated.sentAt;
    this.errorMessage = validated.errorMessage;
  }

  public static create(data: BirthdayMessageType): BirthdayMessage {
    try {
      return new BirthdayMessage(data);
    } catch (error) {
      if (error instanceof ZodError) {
        const firstError = error.issues[0];
        throw new ValidationError(
          firstError?.message ?? 'Validation failed',
          firstError?.path[0]?.toString()
        );
      }
      throw error;
    }
  }

  public static createForUser(
    id: string,
    userId: string,
    userFirstName: string,
    userLastName: string,
    scheduledTime: Date
  ): BirthdayMessage {
    const messageText = `Hey, ${userFirstName} ${userLastName}, it's your birthday.`;

    return BirthdayMessage.create({
      id,
      userId,
      message: messageText,
      scheduledAt: scheduledTime,
      status: 'pending',
      attemptCount: 0,
      createdAt: new Date(),
    });
  }

  public canRetry(): boolean {
    return this.status === 'failed' && this.attemptCount < DOMAIN_CONSTANTS.MAX_RETRY_ATTEMPTS;
  }

  public markAsSent(): BirthdayMessage {
    return BirthdayMessage.create({
      id: this.id,
      userId: this.userId,
      message: this.message,
      scheduledAt: this.scheduledAt,
      status: 'sent',
      attemptCount: this.attemptCount,
      createdAt: this.createdAt,
      sentAt: new Date(),
      errorMessage: undefined,
    });
  }

  public markAsFailed(errorMessage: string): BirthdayMessage {
    return BirthdayMessage.create({
      id: this.id,
      userId: this.userId,
      message: this.message,
      scheduledAt: this.scheduledAt,
      status: 'failed',
      attemptCount: this.attemptCount + 1,
      createdAt: this.createdAt,
      sentAt: this.sentAt,
      errorMessage,
    });
  }

  public isScheduledFor(date: Date): boolean {
    const messageDate = new Date(this.scheduledAt);
    messageDate.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    return messageDate.getTime() === date.getTime();
  }

  public isDue(currentTime: Date = new Date()): boolean {
    return this.scheduledAt <= currentTime && this.status === 'pending';
  }
}
