import { DOMAIN_CONSTANTS } from '@/domain/types';
import { z } from 'zod';

/**
 * Message status enumeration schema
 */
export const MessageStatusSchema = z.enum(['pending', 'sent', 'failed']);

/**
 * BirthdayMessage entity validation schema
 */
export const BirthdayMessageSchema = z
  .object({
    id: z.string().trim().min(1, 'Message ID is required'),
    userId: z.string().trim().min(1, 'User ID is required'),
    message: z.string().trim().min(1, 'Message content is required'),
    scheduledAt: z.date({
      message: 'Valid scheduled date is required',
    }),
    status: MessageStatusSchema,
    attemptCount: z
      .number()
      .int('Attempt count must be an integer')
      .min(0, 'Attempt count cannot be negative')
      .max(
        DOMAIN_CONSTANTS.MAX_RETRY_ATTEMPTS,
        `Attempt count must be between 0 and ${DOMAIN_CONSTANTS.MAX_RETRY_ATTEMPTS}`
      )
      .default(0),
    createdAt: z.date().default(() => new Date()),
    sentAt: z.date().optional(),
    errorMessage: z.string().optional(),
  })
  .refine(
    data => {
      // Business rule: sent messages must have sentAt timestamp
      if (data.status === 'sent' && !data.sentAt) {
        return false;
      }
      return true;
    },
    {
      message: 'Sent messages must have a sentAt timestamp',
      path: ['sentAt'],
    }
  )
  .refine(
    data => {
      // Business rule: failed messages must have an error message
      if (data.status === 'failed' && (!data.errorMessage || !data.errorMessage.trim())) {
        return false;
      }
      return true;
    },
    {
      message: 'Failed messages must have an error message',
      path: ['errorMessage'],
    }
  );

/**
 * Schema for creating a birthday message (with minimal required fields)
 */
export const CreateBirthdayMessageSchema = BirthdayMessageSchema.omit({
  createdAt: true,
  sentAt: true,
  errorMessage: true,
}).extend({
  status: MessageStatusSchema.default('pending'),
  attemptCount: z.number().int().min(0).max(DOMAIN_CONSTANTS.MAX_RETRY_ATTEMPTS).default(0),
});

// Type inference from schemas
export type BirthdayMessageType = z.infer<typeof BirthdayMessageSchema>;
export type CreateBirthdayMessageType = z.infer<typeof CreateBirthdayMessageSchema>;
export type MessageStatus = z.infer<typeof MessageStatusSchema>;
