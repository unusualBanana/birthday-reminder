import type { MessageQueueInterface } from '@/application';
import type { BirthdayMessage } from '@/domain/entities/birthday-message.entity';

/**
 * Simple in-memory message queue
 * For production, replace with SQS or Redis
 */
export class SimpleMessageQueue implements MessageQueueInterface {
  private readonly queue: BirthdayMessage[] = [];
  private readonly processedMessages = new Set<string>();

  async sendMessage(message: BirthdayMessage): Promise<void> {
    // Avoid duplicates
    if (this.processedMessages.has(message.id)) {
      return;
    }

    this.queue.push(message);
  }

  async receiveMessages(): Promise<BirthdayMessage[]> {
    // Return all pending messages and mark as processed
    const messages = [...this.queue];

    // Clear queue and mark messages as processed
    this.queue.length = 0;
    messages.forEach(msg => this.processedMessages.add(msg.id));

    return messages;
  }

  async deleteMessage(messageId: string): Promise<void> {
    // In a real queue, this would acknowledge message processing
    // Here we just ensure it's marked as processed
    this.processedMessages.add(messageId);
  }

  // Utility method for testing/monitoring
  getQueueSize(): number {
    return this.queue.length;
  }

  // Utility method to clear processed messages (for testing)
  clearProcessedMessages(): void {
    this.processedMessages.clear();
  }
}
