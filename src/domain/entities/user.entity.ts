import { ZodError } from 'zod';
import { UserSchema, type UserType } from '../schemas/user.schema';
import { ValidationError } from '../types';

/**
 * User domain entity
 */
export class User {
  public readonly id: string;
  public readonly firstName: string;
  public readonly lastName: string;
  public readonly birthday: Date;
  public readonly timezone: string;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;
  public readonly isActive: boolean;

  constructor(data: UserType) {
    // Validate using Zod schema
    const validated = UserSchema.parse(data);

    // Assign validated properties
    this.id = validated.id;
    this.firstName = validated.firstName;
    this.lastName = validated.lastName;
    this.birthday = validated.birthday;
    this.timezone = validated.timezone;
    this.createdAt = validated.createdAt;
    this.updatedAt = validated.updatedAt;
    this.isActive = validated.isActive;
  }

  /**
   * Factory method to create a User with error handling
   */
  public static create(data: UserType): User {
    try {
      return new User(data);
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
