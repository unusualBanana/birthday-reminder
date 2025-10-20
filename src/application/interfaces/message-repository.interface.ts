import type { BirthdayMessage } from '@/domain/entities/birthday-message.entity';

export interface MessageRepositoryInterface {
  save(message: BirthdayMessage): Promise<BirthdayMessage>;
  findById(id: string): Promise<BirthdayMessage | null>;
  findByUserId(userId: string): Promise<BirthdayMessage[]>;
  findPendingMessages(before: Date): Promise<BirthdayMessage[]>;
  update(message: BirthdayMessage): Promise<BirthdayMessage>;
}
