import { ZodError } from 'zod';
import {
  BirthdayMessageSchema,
  type BirthdayMessageType,
  type MessageStatus,
} from '../schemas/birthday-message.schema';
import { ValidationError } from '../types';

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
}
