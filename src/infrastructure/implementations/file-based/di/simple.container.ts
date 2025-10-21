import { BirthdayEventCalculatorService } from '@/application/services/birthday-event-calculator.service';
import { BirthdaySchedulerService } from '@/application/services/birthday-scheduler.service';
import { EventBirthdaySchedulerService } from '@/application/services/event-birthday-scheduler.service';
import { MessageDeliveryService } from '@/application/services/message-delivery.service';
import { UserService } from '@/application/services/user.service';

// Shared configuration
import { config } from '@/infrastructure/shared/config/simple.config';
import type { InfrastructureProvider } from '@/infrastructure/shared/interfaces';

import { SimpleMessageQueue } from '../messaging/simple-message.queue';
import { SimpleWebhookClient } from '../notifications/simple-webhook.client';
import { FileBirthdayEventScheduler } from '../scheduling/file-birthday-event-scheduler';
import { FileBirthdayEventRepository } from '../storage/file-birthday-event.repository';
import { FileMessageRepository } from '../storage/file-message.repository';
// File-based implementations
import { FileUserRepository } from '../storage/file-user.repository';
import { SimpleTimezoneService } from '../timezone/simple-timezone.service';

/**
 * File-based infrastructure container
 * Implements InfrastructureProvider for file-based storage
 */
export class SimpleContainer implements InfrastructureProvider {
  private readonly userRepository: FileUserRepository;
  private readonly messageRepository: FileMessageRepository;
  private readonly birthdayEventRepository: FileBirthdayEventRepository;
  private readonly webhookClient: SimpleWebhookClient;
  private readonly timezoneService: SimpleTimezoneService;
  private readonly messageQueue: SimpleMessageQueue;
  private readonly eventScheduler: FileBirthdayEventScheduler;

  private readonly birthdayEventCalculatorService: BirthdayEventCalculatorService;
  private readonly eventBirthdaySchedulerService: EventBirthdaySchedulerService;
  private readonly userService: UserService;
  private readonly birthdaySchedulerService: BirthdaySchedulerService;
  private readonly messageDeliveryService: MessageDeliveryService;

  constructor() {
    // Infrastructure layer
    this.userRepository = new FileUserRepository(config.dataPath);
    this.messageRepository = new FileMessageRepository(config.dataPath);
    this.birthdayEventRepository = new FileBirthdayEventRepository(config.dataPath);
    this.webhookClient = new SimpleWebhookClient(config.webhookUrl, config.webhookTimeout);
    this.timezoneService = new SimpleTimezoneService();
    this.messageQueue = new SimpleMessageQueue();
    this.eventScheduler = new FileBirthdayEventScheduler(config.dataPath);

    // Application services
    this.birthdayEventCalculatorService = new BirthdayEventCalculatorService();
    this.eventBirthdaySchedulerService = new EventBirthdaySchedulerService(
      this.birthdayEventRepository,
      this.eventScheduler,
      this.birthdayEventCalculatorService,
      this.messageRepository,
      this.messageQueue
    );

    // User service with event integration
    this.userService = new UserService(this.userRepository, this.eventBirthdaySchedulerService);

    // Birthday scheduler service (now event-driven)
    this.birthdaySchedulerService = new BirthdaySchedulerService(
      this.eventBirthdaySchedulerService
    );

    this.messageDeliveryService = new MessageDeliveryService(
      this.messageRepository,
      this.webhookClient
    );
  }

  // Service getters
  getUserService(): UserService {
    return this.userService;
  }

  getBirthdaySchedulerService(): BirthdaySchedulerService {
    return this.birthdaySchedulerService;
  }

  getMessageDeliveryService(): MessageDeliveryService {
    return this.messageDeliveryService;
  }

  getBirthdayEventCalculatorService(): BirthdayEventCalculatorService {
    return this.birthdayEventCalculatorService;
  }

  getEventBirthdaySchedulerService(): EventBirthdaySchedulerService {
    return this.eventBirthdaySchedulerService;
  }

  // Infrastructure getters (for testing)
  getUserRepository(): FileUserRepository {
    return this.userRepository;
  }

  getMessageRepository(): FileMessageRepository {
    return this.messageRepository;
  }

  getBirthdayEventRepository(): FileBirthdayEventRepository {
    return this.birthdayEventRepository;
  }

  getTimezoneService(): SimpleTimezoneService {
    return this.timezoneService;
  }

  getMessageQueue(): SimpleMessageQueue {
    return this.messageQueue;
  }

  getWebhookClient(): SimpleWebhookClient {
    return this.webhookClient;
  }

  getEventScheduler(): FileBirthdayEventScheduler {
    return this.eventScheduler;
  }

  // Cleanup for testing
  async cleanup(): Promise<void> {
    // Clear test data for file-based storage
    if (config.nodeEnv === 'test') {
      this.messageQueue.clearProcessedMessages();
      await this.birthdayEventRepository.cleanup();
      await this.eventScheduler.cleanup();
    }
  }
}

// Export singleton instance
export const container = new SimpleContainer();
