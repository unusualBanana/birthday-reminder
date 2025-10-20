import { BirthdaySchedulerService } from '@/application/services/birthday-scheduler.service';
import { MessageDeliveryService } from '@/application/services/message-delivery.service';
import { UserService } from '@/application/services/user.service';

// Shared configuration
import { config } from '@/infrastructure/shared/config/simple.config';
import type { InfrastructureProvider } from '@/infrastructure/shared/interfaces';

import { SimpleMessageQueue } from '../messaging/simple-message.queue';
import { SimpleWebhookClient } from '../notifications/simple-webhook.client';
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
  private readonly webhookClient: SimpleWebhookClient;
  private readonly timezoneService: SimpleTimezoneService;
  private readonly messageQueue: SimpleMessageQueue;

  private readonly userService: UserService;
  private readonly birthdaySchedulerService: BirthdaySchedulerService;
  private readonly messageDeliveryService: MessageDeliveryService;

  constructor() {
    // Infrastructure layer
    this.userRepository = new FileUserRepository(config.dataPath);
    this.messageRepository = new FileMessageRepository(config.dataPath);
    this.webhookClient = new SimpleWebhookClient(config.webhookUrl, config.webhookTimeout);
    this.timezoneService = new SimpleTimezoneService();
    this.messageQueue = new SimpleMessageQueue();

    // Application layer
    this.userService = new UserService(this.userRepository);
    this.birthdaySchedulerService = new BirthdaySchedulerService(
      this.userRepository,
      this.messageRepository,
      this.messageQueue,
      this.timezoneService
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

  // Infrastructure getters (for testing)
  getUserRepository(): FileUserRepository {
    return this.userRepository;
  }

  getMessageRepository(): FileMessageRepository {
    return this.messageRepository;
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

  // Cleanup for testing
  async cleanup(): Promise<void> {
    // In a real implementation, this would close database connections, etc.
    // For file-based storage, we might want to clear test data
    if (config.nodeEnv === 'test') {
      this.messageQueue.clearProcessedMessages();
    }
  }
}

// Export singleton instance
export const container = new SimpleContainer();
