/**
 * Infrastructure provider interface
 * Contract that all infrastructure implementations must follow
 */
import type {
  MessageQueueInterface,
  MessageRepositoryInterface,
  TimezoneServiceInterface,
  UserRepositoryInterface,
  WebhookClientInterface,
} from '@/application';
import type { BirthdaySchedulerService } from '@/application/services/birthday-scheduler.service';
import type { MessageDeliveryService } from '@/application/services/message-delivery.service';
import type { UserService } from '@/application/services/user.service';

export interface InfrastructureProvider {
  // Repositories
  getUserRepository(): UserRepositoryInterface;
  getMessageRepository(): MessageRepositoryInterface;

  // Services
  getTimezoneService(): TimezoneServiceInterface;
  getWebhookClient(): WebhookClientInterface;
  getMessageQueue(): MessageQueueInterface;

  // Application Services (for Lambda handlers)
  getUserService(): UserService;
  getBirthdaySchedulerService(): BirthdaySchedulerService;
  getMessageDeliveryService(): MessageDeliveryService;

  // Lifecycle
  initialize?(): Promise<void>;
  cleanup?(): Promise<void>;
}
