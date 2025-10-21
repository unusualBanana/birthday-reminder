import type { MessageRepositoryInterface, WebhookClientInterface } from '@/application';

export class MessageDeliveryService {
  constructor(
    private readonly messageRepository: MessageRepositoryInterface,
    private readonly webhookClient: WebhookClientInterface
  ) {}

  async processMessage(messageId: string): Promise<void> {
    const message = await this.messageRepository.findById(messageId);

    if (!message) {
      throw new Error(`Message with ID ${messageId} not found`);
    }

    if (message.status === 'sent') {
      return;
    }

    try {
      await this.webhookClient.sendBirthdayMessage(message);

      const sentMessage = message.markAsSent();
      await this.messageRepository.update(sentMessage);
    } catch (error) {
      const failedMessage = message.markAsFailed(
        error instanceof Error ? error.message : 'Unknown error'
      );
      await this.messageRepository.update(failedMessage);

      throw error;
    }
  }

  async canRetry(messageId: string): Promise<boolean> {
    const message = await this.messageRepository.findById(messageId);

    if (!message) {
      return false;
    }

    return message.canRetry();
  }

  async getMessageStatus(messageId: string): Promise<{
    status: string;
    attemptCount: number;
    sentAt?: Date;
    errorMessage?: string;
  } | null> {
    const message = await this.messageRepository.findById(messageId);

    if (!message) {
      return null;
    }

    return {
      status: message.status,
      attemptCount: message.attemptCount,
      ...(message.sentAt && { sentAt: message.sentAt }),
      ...(message.errorMessage && { errorMessage: message.errorMessage }),
    };
  }
}
