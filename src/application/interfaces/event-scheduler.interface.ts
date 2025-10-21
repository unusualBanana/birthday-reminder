import type { BirthdayEvent } from '@/domain/entities/birthday-event.entity';

export interface EventSchedulerInterface {
  scheduleEvent(event: BirthdayEvent): Promise<string>;

  cancelEvent(eventId: string): Promise<void>;

  getScheduledEvents(): Promise<BirthdayEvent[]>;

  getEventsToProcess(currentTime?: Date): Promise<BirthdayEvent[]>;

  updateEvent(eventId: string, updatedEvent: BirthdayEvent): Promise<void>;

  isEventScheduled(eventId: string): Promise<boolean>;
}
