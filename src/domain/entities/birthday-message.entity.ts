import {
  BirthdayMessageSchema,
  type BirthdayMessageType,
  type MessageStatus,
} from '@/domain/schemas/birthday-message.schema';
import { DOMAIN_CONSTANTS, ValidationError } from '@/domain/types';
import { ZodError } from 'zod';

/**
 * BirthdayMessage domain entity representing a birthday message in the system
 */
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
    // Validate using Zod schema
    const validated = BirthdayMessageSchema.parse(data);

    // Assign validated properties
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

  /**
   * Factory method to create a BirthdayMessage with error handling
   */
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

  /**
   * Factory method to create a birthday message for a user
   */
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

  /**
   * Check if this message can be retried based on attempt count and status
   */
  public canRetry(): boolean {
    return this.status === 'failed' && this.attemptCount < DOMAIN_CONSTANTS.MAX_RETRY_ATTEMPTS;
  }

  /**
   * Mark message as sent and return new instance
   */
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

  /**
   * Mark message as failed with error message and increment attempt count
   */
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
      errorMessage: errorMessage,
    });
  }

  /**
   * Get message status information
   */
  public getStatusInfo(): {
    status: string;
    attemptCount: number;
    sentAt?: Date;
    errorMessage?: string;
  } {
    return {
      status: this.status,
      attemptCount: this.attemptCount,
      ...(this.sentAt && { sentAt: this.sentAt }),
      ...(this.errorMessage && { errorMessage: this.errorMessage }),
    };
  }
}
