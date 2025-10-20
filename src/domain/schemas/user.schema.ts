import { DOMAIN_CONSTANTS } from '@/domain/types';
import { z } from 'zod';

/**
 * Timezone validation helper
 * Validates IANA timezone format and actual timezone existence
 */
const validateTimezone = (tz: string): boolean => {
  try {
    // Check if timezone is valid by creating a DateTimeFormat
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

/**
 * User entity validation schema
 */
export const UserSchema = z.object({
  id: z.string().trim().min(1, 'User ID is required'),
  firstName: z
    .string()
    .trim()
    .min(DOMAIN_CONSTANTS.MIN_NAME_LENGTH, 'First name is required')
    .max(
      DOMAIN_CONSTANTS.MAX_NAME_LENGTH,
      `First name must be ${DOMAIN_CONSTANTS.MAX_NAME_LENGTH} characters or less`
    ),
  lastName: z
    .string()
    .trim()
    .min(DOMAIN_CONSTANTS.MIN_NAME_LENGTH, 'Last name is required')
    .max(
      DOMAIN_CONSTANTS.MAX_NAME_LENGTH,
      `Last name must be ${DOMAIN_CONSTANTS.MAX_NAME_LENGTH} characters or less`
    ),
  birthday: z.date({
    message: 'Valid birthday is required',
  }),
  timezone: z.string().min(1, 'Timezone is required').refine(validateTimezone, 'Invalid timezone'),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
  isActive: z.boolean().default(true),
});

/**
 * Schema for creating a user from external data (API, etc.)
 */
export const CreateUserDataSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  birthday: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Birthday must be in YYYY-MM-DD format')
    .transform(str => new Date(str))
    .refine(date => !Number.isNaN(date.getTime()), 'Invalid date format'),
  timezone: z.string().min(1).refine(validateTimezone, 'Invalid timezone'),
});

/**
 * Schema for updating user data (all fields optional except those that shouldn't change)
 */
export const UpdateUserDataSchema = UserSchema.partial().omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Type inference from schemas
export type UserType = z.infer<typeof UserSchema>;
export type CreateUserDataType = z.infer<typeof CreateUserDataSchema>;
export type UpdateUserDataType = z.infer<typeof UpdateUserDataSchema>;
