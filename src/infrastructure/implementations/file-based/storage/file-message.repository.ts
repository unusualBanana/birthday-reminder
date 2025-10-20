import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import type { MessageRepositoryInterface } from '@/application';
import { BirthdayMessage } from '@/domain/entities/birthday-message.entity';

/**
 * Simple file-based message repository
 * Stores messages in JSON files for simplicity and portability
 */
export class FileMessageRepository implements MessageRepositoryInterface {
  private readonly dataFile: string;

  constructor(dataDirectory = './data') {
    this.dataFile = join(dataDirectory, 'messages.json');
  }

  async save(message: BirthdayMessage): Promise<BirthdayMessage> {
    const messages = await this.loadMessages();
    messages.push(message);
    await this.saveMessages(messages);
    return message;
  }

  async findById(id: string): Promise<BirthdayMessage | null> {
    const messages = await this.loadMessages();
    return messages.find(message => message.id === id) || null;
  }

  async findByUserId(userId: string): Promise<BirthdayMessage[]> {
    const messages = await this.loadMessages();
    return messages.filter(message => message.userId === userId);
  }

  async findPendingMessages(before: Date): Promise<BirthdayMessage[]> {
    const messages = await this.loadMessages();
    return messages.filter(
      message => message.status === 'pending' && message.scheduledAt <= before
    );
  }

  async update(message: BirthdayMessage): Promise<BirthdayMessage> {
    const messages = await this.loadMessages();
    const index = messages.findIndex(m => m.id === message.id);

    if (index === -1) {
      throw new Error(`Message with ID ${message.id} does not exist`);
    }

    messages[index] = message;
    await this.saveMessages(messages);
    return message;
  }

  private async loadMessages(): Promise<BirthdayMessage[]> {
    try {
      await this.ensureDataDirectory();
      const data = await fs.readFile(this.dataFile, 'utf-8');
      const messagesData = JSON.parse(data);

      // Convert plain objects back to BirthdayMessage entities
      return messagesData.map(
        (messageData: {
          id: string;
          userId: string;
          message: string;
          scheduledAt: string;
          status: 'pending' | 'sent' | 'failed';
          attemptCount: number;
          createdAt: string;
          sentAt?: string;
          errorMessage?: string;
        }) =>
          BirthdayMessage.create({
            id: messageData.id,
            userId: messageData.userId,
            message: messageData.message,
            scheduledAt: new Date(messageData.scheduledAt),
            status: messageData.status,
            attemptCount: messageData.attemptCount,
            createdAt: new Date(messageData.createdAt),
            sentAt: messageData.sentAt ? new Date(messageData.sentAt) : undefined,
            errorMessage: messageData.errorMessage,
          })
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return []; // File doesn't exist yet
      }
      throw new Error(
        `Failed to load messages: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private async saveMessages(messages: BirthdayMessage[]): Promise<void> {
    try {
      await this.ensureDataDirectory();

      // Convert BirthdayMessage entities to plain objects for JSON storage
      const messagesData = messages.map(message => ({
        id: message.id,
        userId: message.userId,
        message: message.message,
        scheduledAt: message.scheduledAt.toISOString(),
        status: message.status,
        attemptCount: message.attemptCount,
        createdAt: message.createdAt.toISOString(),
        sentAt: message.sentAt?.toISOString(),
        errorMessage: message.errorMessage,
      }));

      await fs.writeFile(this.dataFile, JSON.stringify(messagesData, null, 2), 'utf-8');
    } catch (error) {
      throw new Error(
        `Failed to save messages: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private async ensureDataDirectory(): Promise<void> {
    const dataDir = join(this.dataFile, '..');
    try {
      await fs.access(dataDir);
    } catch {
      await fs.mkdir(dataDir, { recursive: true });
    }
  }
}
