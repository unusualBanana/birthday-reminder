// Re-export types from schemas for backward compatibility
export type { MessageStatus } from '@/domain/schemas/birthday-message.schema';
export type { CreateUserDataType as CreateUserData } from '@/domain/schemas/user.schema';
export type { UpdateUserDataType as UpdateUserData } from '@/domain/schemas/user.schema';

/**
 * Domain constants
 */
export const DOMAIN_CONSTANTS = {
  BIRTHDAY_HOUR: 9,
  MAX_RETRY_ATTEMPTS: 3,
  MAX_NAME_LENGTH: 50,
  MIN_NAME_LENGTH: 1,
} as const;

/**
 * Domain errors
 */
export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly field?: string
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, field?: string) {
    super(message, 'VALIDATION_ERROR', field);
    this.name = 'ValidationError';
  }
}
