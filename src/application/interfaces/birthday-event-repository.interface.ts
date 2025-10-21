/**
 * Birthday Event Repository Interface
 * Defines contract for persisting and retrieving birthday events
 */
import type { BirthdayEvent } from '@/domain/entities/birthday-event.entity';

export interface BirthdayEventRepositoryInterface {
  save(event: BirthdayEvent): Promise<void>;

  findByUserId(userId: string): Promise<BirthdayEvent | null>;

  findById(eventId: string): Promise<BirthdayEvent | null>;

  deleteByUserId(userId: string): Promise<boolean>;

  deleteById(eventId: string): Promise<boolean>;

  findEventsToProcess(currentTime: Date): Promise<BirthdayEvent[]>;

  findByStatus(
    status: 'scheduled' | 'processing' | 'completed' | 'failed'
  ): Promise<BirthdayEvent[]>;

  update(event: BirthdayEvent): Promise<void>;

  findAll(): Promise<BirthdayEvent[]>;

  findOverdueEvents(currentTime: Date): Promise<BirthdayEvent[]>;

  countByStatus(status: 'scheduled' | 'processing' | 'completed' | 'failed'): Promise<number>;
}
