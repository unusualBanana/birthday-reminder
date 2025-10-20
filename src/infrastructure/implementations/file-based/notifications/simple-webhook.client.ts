import type { WebhookClientInterface } from '@/application';
import type { BirthdayMessage } from '@/domain/entities/birthday-message.entity';

/**
 * Simple webhook client using native fetch
 * No complex retry logic - let Lambda/external systems handle retries
 */
export class SimpleWebhookClient implements WebhookClientInterface {
  constructor(
    private readonly webhookUrl: string,
    private readonly timeout = 10000
  ) {}

  async sendBirthdayMessage(message: BirthdayMessage): Promise<void> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const payload = {
        type: 'birthday-reminder',
        message: {
          id: message.id,
          userId: message.userId,
          content: message.message,
          scheduledFor: message.scheduledAt.toISOString(),
          status: message.status,
          attemptCount: message.attemptCount,
          createdAt: message.createdAt.toISOString(),
          sentAt: message.sentAt?.toISOString(),
        },
      };

      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'BirthdayReminder/1.0',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Webhook failed with status ${response.status}: ${response.statusText}`);
      }

      // Success - no need to parse response body
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error(`Webhook request timed out after ${this.timeout}ms`);
        }
        throw new Error(`Webhook request failed: ${error.message}`);
      }
      throw new Error('Webhook request failed with unknown error');
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
