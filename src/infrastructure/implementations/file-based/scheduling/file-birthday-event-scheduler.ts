/**
 * File-based Birthday Event Scheduler
 * Implements EventSchedulerInterface using file-based storage for development
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { EventSchedulerInterface } from '@/application/interfaces/event-scheduler.interface';
import { BirthdayEvent } from '@/domain/entities/birthday-event.entity';

interface ScheduledEventRecord {
  eventId: string;
  scheduledAt: string; // ISO string
  event: ReturnType<BirthdayEvent['toPlainObject']>;
}

export class FileBirthdayEventScheduler implements EventSchedulerInterface {
  private readonly schedulerFilePath: string;

  constructor(dataPath: string) {
    this.schedulerFilePath = path.join(dataPath, 'scheduled-events.json');
  }

  /**
   * Schedule a birthday event
   */
  async scheduleEvent(event: BirthdayEvent): Promise<string> {
    const records = await this.loadScheduledEvents();

    // Remove any existing scheduled event for this user
    const filteredRecords = records.filter(r => r.event.userId !== event.userId);

    // Add new scheduled event
    const newRecord: ScheduledEventRecord = {
      eventId: event.id,
      scheduledAt: event.nextBirthdayAt.toISOString(),
      event: event.toPlainObject(),
    };

    filteredRecords.push(newRecord);

    await this.saveScheduledEvents(filteredRecords);

    console.log(`📅 Scheduled event ${event.id} for ${event.nextBirthdayAt.toISOString()}`);

    return event.id;
  }

  /**
   * Cancel a scheduled event
   */
  async cancelEvent(eventId: string): Promise<void> {
    const records = await this.loadScheduledEvents();
    const filteredRecords = records.filter(r => r.eventId !== eventId);

    const wasRemoved = filteredRecords.length < records.length;

    if (wasRemoved) {
      await this.saveScheduledEvents(filteredRecords);
      console.log(`🚫 Cancelled scheduled event ${eventId}`);
    }
  }

  /**
   * Get all scheduled events
   */
  async getScheduledEvents(): Promise<BirthdayEvent[]> {
    const records = await this.loadScheduledEvents();

    return records.map(record => {
      // Convert date strings back to Date objects for the event
      const eventData = {
        ...record.event,
        nextBirthdayAt: new Date(record.event.nextBirthdayAt),
        createdAt: new Date(record.event.createdAt),
        updatedAt: new Date(record.event.updatedAt),
      };

      // Type assertion since we know the structure is correct
      return new BirthdayEvent(eventData);
    });
  }

  /**
   * Get events that are due for processing
   */
  async getEventsToProcess(currentTime: Date = new Date()): Promise<BirthdayEvent[]> {
    const records = await this.loadScheduledEvents();

    const dueRecords = records.filter(record => {
      const scheduledTime = new Date(record.scheduledAt);
      return scheduledTime <= currentTime && record.event.status === 'scheduled';
    });

    return dueRecords.map(record => {
      // Convert date strings back to Date objects for the event
      const eventData = {
        ...record.event,
        nextBirthdayAt: new Date(record.event.nextBirthdayAt),
        createdAt: new Date(record.event.createdAt),
        updatedAt: new Date(record.event.updatedAt),
      };

      // Import and create BirthdayEvent
      return new BirthdayEvent(eventData);
    });
  }

  /**
   * Update an existing scheduled event
   */
  async updateEvent(eventId: string, updatedEvent: BirthdayEvent): Promise<void> {
    const records = await this.loadScheduledEvents();
    const recordIndex = records.findIndex(r => r.eventId === eventId);

    if (recordIndex === -1) {
      throw new Error(`Scheduled event with ID ${eventId} not found`);
    }

    // Update the record
    records[recordIndex] = {
      eventId: updatedEvent.id,
      scheduledAt: updatedEvent.nextBirthdayAt.toISOString(),
      event: updatedEvent.toPlainObject(),
    };

    await this.saveScheduledEvents(records);

    console.log(`🔄 Updated scheduled event ${eventId}`);
  }

  /**
   * Check if an event is scheduled
   */
  async isEventScheduled(eventId: string): Promise<boolean> {
    const records = await this.loadScheduledEvents();
    return records.some(r => r.eventId === eventId);
  }

  /**
   * Get scheduled events count
   */
  async getScheduledEventsCount(): Promise<number> {
    const records = await this.loadScheduledEvents();
    return records.length;
  }

  /**
   * Get events scheduled for a specific date range
   */
  async getEventsInDateRange(startDate: Date, endDate: Date): Promise<BirthdayEvent[]> {
    const records = await this.loadScheduledEvents();

    const eventsInRange = records.filter(record => {
      const scheduledTime = new Date(record.scheduledAt);
      return scheduledTime >= startDate && scheduledTime <= endDate;
    });

    return eventsInRange.map(record => {
      const eventData = {
        ...record.event,
        nextBirthdayAt: new Date(record.event.nextBirthdayAt),
        createdAt: new Date(record.event.createdAt),
        updatedAt: new Date(record.event.updatedAt),
      };

      return new BirthdayEvent(eventData);
    });
  }

  /**
   * Load scheduled events from file
   */
  private async loadScheduledEvents(): Promise<ScheduledEventRecord[]> {
    try {
      await this.ensureDataDirectoryExists();

      const data = await fs.readFile(this.schedulerFilePath, 'utf-8');
      return JSON.parse(data);
    } catch (error: unknown) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        // File doesn't exist, return empty array
        return [];
      }
      throw error;
    }
  }

  /**
   * Save scheduled events to file
   */
  private async saveScheduledEvents(records: ScheduledEventRecord[]): Promise<void> {
    await this.ensureDataDirectoryExists();

    const data = JSON.stringify(records, null, 2);
    await fs.writeFile(this.schedulerFilePath, data, 'utf-8');
  }

  /**
   * Ensure the data directory exists
   */
  private async ensureDataDirectoryExists(): Promise<void> {
    const dataDir = path.dirname(this.schedulerFilePath);

    try {
      await fs.access(dataDir);
    } catch {
      await fs.mkdir(dataDir, { recursive: true });
    }
  }

  /**
   * Cleanup method for testing
   */
  async cleanup(): Promise<void> {
    try {
      await fs.unlink(this.schedulerFilePath);
    } catch (error: unknown) {
      if (error instanceof Error && 'code' in error && error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  /**
   * Get scheduler statistics
   */
  async getStatistics(): Promise<{
    totalScheduled: number;
    dueForProcessing: number;
    overdue: number;
  }> {
    const records = await this.loadScheduledEvents();
    const currentTime = new Date();

    const totalScheduled = records.length;
    const dueForProcessing = records.filter(record => {
      const scheduledTime = new Date(record.scheduledAt);
      return scheduledTime <= currentTime && record.event.status === 'scheduled';
    }).length;

    const overdue = records.filter(record => {
      const scheduledTime = new Date(record.scheduledAt);
      const hoursSinceScheduled =
        (currentTime.getTime() - scheduledTime.getTime()) / (1000 * 60 * 60);
      return hoursSinceScheduled > 1 && record.event.status === 'scheduled';
    }).length;

    return {
      totalScheduled,
      dueForProcessing,
      overdue,
    };
  }
}
