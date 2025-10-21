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
import type { BirthdayEventRepositoryInterface } from '@/application/interfaces/birthday-event-repository.interface';
import type { EventSchedulerInterface } from '@/application/interfaces/event-scheduler.interface';
import type { BirthdayEventCalculatorService } from '@/application/services/birthday-event-calculator.service';
import type { BirthdaySchedulerService } from '@/application/services/birthday-scheduler.service';
import type { EventBirthdaySchedulerService } from '@/application/services/event-birthday-scheduler.service';
import type { MessageDeliveryService } from '@/application/services/message-delivery.service';
import type { UserService } from '@/application/services/user.service';

export interface InfrastructureProvider {
  // Repositories
  getUserRepository(): UserRepositoryInterface;
  getMessageRepository(): MessageRepositoryInterface;
  getBirthdayEventRepository(): BirthdayEventRepositoryInterface;

  // Services
  getTimezoneService(): TimezoneServiceInterface;
  getWebhookClient(): WebhookClientInterface;
  getMessageQueue(): MessageQueueInterface;
  getEventScheduler(): EventSchedulerInterface;

  // Application Services (for Lambda handlers)
  getUserService(): UserService;
  getBirthdaySchedulerService(): BirthdaySchedulerService;
  getMessageDeliveryService(): MessageDeliveryService;
  getBirthdayEventCalculatorService(): BirthdayEventCalculatorService;
  getEventBirthdaySchedulerService(): EventBirthdaySchedulerService;

  // Lifecycle
  initialize?(): Promise<void>;
  cleanup?(): Promise<void>;
}
