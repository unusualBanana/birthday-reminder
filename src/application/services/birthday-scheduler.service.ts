import type {
  MessageQueueInterface,
  MessageRepositoryInterface,
  TimezoneServiceInterface,
  UserRepositoryInterface,
} from '@/application';
import { BirthdayMessage } from '@/domain/entities/birthday-message.entity';
import type { User } from '@/domain/entities/user.entity';

export class BirthdaySchedulerService {
  constructor(
    private readonly userRepository: UserRepositoryInterface,
    private readonly messageRepository: MessageRepositoryInterface,
    private readonly messageQueue: MessageQueueInterface,
    private readonly timezoneService: TimezoneServiceInterface,
    private readonly idGenerator: () => string = () => crypto.randomUUID()
  ) {}

  async processBirthdayReminders(): Promise<void> {
    const activeTimezones = this.timezoneService.getActiveTimezones();

    for (const timezone of activeTimezones) {
      if (this.timezoneService.isTime9AMInTimezone(timezone)) {
        await this.processBirthdaysForTimezone(timezone);
      }
    }
  }

  private async processBirthdaysForTimezone(timezone: string): Promise<void> {
    const currentTime = this.timezoneService.getCurrentTimeInTimezone(timezone);
    const month = currentTime.getMonth() + 1;
    const day = currentTime.getDate();

    const users = await this.userRepository.findByBirthdayAndTimezone(month, day, timezone);

    for (const user of users) {
      await this.scheduleBirthdayMessage(user);
    }
  }

  private async scheduleBirthdayMessage(user: User): Promise<void> {
    // Check if user already has a birthday message sent today
    const existingMessages = await this.messageRepository.findByUserId(user.id);
    const today = new Date().toISOString().split('T')[0];
    const alreadySentToday = existingMessages.some(
      m => m.scheduledAt.toISOString().split('T')[0] === today && m.status === 'sent'
    );

    if (alreadySentToday) {
      return;
    }

    // Create birthday message
    const message = this.createBirthdayMessage(user, new Date());

    // Save message to repository
    await this.messageRepository.save(message);

    // Queue message for delivery
    await this.messageQueue.sendMessage({
      messageId: message.id,
      userId: message.userId,
      type: 'birthday',
    });
  }

  private createBirthdayMessage(user: User, scheduledTime: Date): BirthdayMessage {
    return BirthdayMessage.createForUser(
      this.idGenerator(),
      user.id,
      user.firstName,
      user.lastName,
      scheduledTime
    );
  }

  async processRecovery(): Promise<void> {
    // Find pending messages from yesterday that weren't sent
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(23, 59, 59, 999); // End of yesterday

    const pendingMessages = await this.messageRepository.findPendingMessages(yesterday);

    for (const message of pendingMessages) {
      // Only retry if message can be retried
      if (message.canRetry()) {
        await this.messageQueue.sendMessage({
          messageId: message.id,
          userId: message.userId,
          type: 'birthday',
          isRecovery: true,
        });
      }
    }
  }
}
