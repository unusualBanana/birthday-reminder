import type { BirthdayMessage } from '@/domain/entities/birthday-message.entity';

export interface WebhookClientInterface {
  sendBirthdayMessage(message: BirthdayMessage): Promise<void>;
}
