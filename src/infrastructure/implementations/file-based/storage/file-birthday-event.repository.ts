/**
 * File-based Birthday Event Repository
 * Implements BirthdayEventRepositoryInterface using JSON file storage
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { BirthdayEventRepositoryInterface } from '@/application/interfaces/birthday-event-repository.interface';
import {
  BirthdayEvent,
  type CreateBirthdayEventData,
} from '@/domain/entities/birthday-event.entity';

export class FileBirthdayEventRepository implements BirthdayEventRepositoryInterface {
  private readonly eventsFilePath: string;

  constructor(dataPath: string) {
    this.eventsFilePath = path.join(dataPath, 'birthday-events.json');
  }

  /**
   * Save a birthday event
   */
  async save(event: BirthdayEvent): Promise<void> {
    const events = await this.loadEvents();

    // Remove existing event for this user if it exists
    const filteredEvents = events.filter(e => e.userId !== event.userId);

    // Add the new event
    filteredEvents.push(event.toPlainObject());

    await this.saveEvents(filteredEvents);
  }

  /**
   * Find a birthday event by user ID
   */
  async findByUserId(userId: string): Promise<BirthdayEvent | null> {
    const events = await this.loadEvents();
    const eventData = events.find(e => e.userId === userId);

    return eventData ? new BirthdayEvent(eventData) : null;
  }

  /**
   * Find a birthday event by event ID
   */
  async findById(eventId: string): Promise<BirthdayEvent | null> {
    const events = await this.loadEvents();
    const eventData = events.find(e => e.id === eventId);

    return eventData ? new BirthdayEvent(eventData) : null;
  }

  /**
   * Delete a birthday event by user ID
   */
  async deleteByUserId(userId: string): Promise<boolean> {
    const events = await this.loadEvents();
    const initialLength = events.length;

    const filteredEvents = events.filter(e => e.userId !== userId);

    if (filteredEvents.length === initialLength) {
      return false; // No event was deleted
    }

    await this.saveEvents(filteredEvents);
    return true;
  }

  /**
   * Delete a birthday event by event ID
   */
  async deleteById(eventId: string): Promise<boolean> {
    const events = await this.loadEvents();
    const initialLength = events.length;

    const filteredEvents = events.filter(e => e.id !== eventId);

    if (filteredEvents.length === initialLength) {
      return false; // No event was deleted
    }

    await this.saveEvents(filteredEvents);
    return true;
  }

  /**
   * Find events that are due for processing
   */
  async findEventsToProcess(currentTime: Date): Promise<BirthdayEvent[]> {
    const events = await this.loadEvents();

    return events
      .filter(eventData => {
        const event = new BirthdayEvent(eventData);
        return event.isDueForProcessing(currentTime);
      })
      .map(eventData => new BirthdayEvent(eventData));
  }

  /**
   * Find events by status
   */
  async findByStatus(
    status: 'scheduled' | 'processing' | 'completed' | 'failed'
  ): Promise<BirthdayEvent[]> {
    const events = await this.loadEvents();

    return events
      .filter(eventData => eventData.status === status)
      .map(eventData => new BirthdayEvent(eventData));
  }

  /**
   * Update an existing birthday event
   */
  async update(event: BirthdayEvent): Promise<void> {
    const events = await this.loadEvents();
    const eventIndex = events.findIndex(e => e.id === event.id);

    if (eventIndex === -1) {
      throw new Error(`Birthday event with ID ${event.id} not found`);
    }

    events[eventIndex] = event.toPlainObject();
    await this.saveEvents(events);
  }

  /**
   * Get all birthday events
   */
  async findAll(): Promise<BirthdayEvent[]> {
    const events = await this.loadEvents();
    return events.map(eventData => new BirthdayEvent(eventData));
  }

  /**
   * Find overdue events (scheduled events past their processing time)
   */
  async findOverdueEvents(currentTime: Date): Promise<BirthdayEvent[]> {
    const events = await this.loadEvents();

    return events
      .filter(eventData => {
        const event = new BirthdayEvent(eventData);
        return event.isOverdue(currentTime);
      })
      .map(eventData => new BirthdayEvent(eventData));
  }

  /**
   * Count events by status
   */
  async countByStatus(
    status: 'scheduled' | 'processing' | 'completed' | 'failed'
  ): Promise<number> {
    const events = await this.loadEvents();
    return events.filter(eventData => eventData.status === status).length;
  }

  /**
   * Load events from file
   */
  private async loadEvents(): Promise<CreateBirthdayEventData[]> {
    try {
      await this.ensureDataDirectoryExists();

      const data = await fs.readFile(this.eventsFilePath, 'utf-8');
      const parsedData = JSON.parse(data);

      // Convert date strings back to Date objects
      return parsedData.map(
        (
          eventData: CreateBirthdayEventData & {
            nextBirthdayAt: string;
            createdAt: string;
            updatedAt: string;
          }
        ) => ({
          ...eventData,
          nextBirthdayAt: new Date(eventData.nextBirthdayAt),
          createdAt: new Date(eventData.createdAt),
          updatedAt: new Date(eventData.updatedAt),
        })
      );
    } catch (error: unknown) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        // File doesn't exist, return empty array
        return [];
      }
      throw error;
    }
  }

  /**
   * Save events to file
   */
  private async saveEvents(events: CreateBirthdayEventData[]): Promise<void> {
    await this.ensureDataDirectoryExists();

    const data = JSON.stringify(events, null, 2);
    await fs.writeFile(this.eventsFilePath, data, 'utf-8');
  }

  /**
   * Ensure the data directory exists
   */
  private async ensureDataDirectoryExists(): Promise<void> {
    const dataDir = path.dirname(this.eventsFilePath);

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
      await fs.unlink(this.eventsFilePath);
    } catch (error: unknown) {
      if (error instanceof Error && 'code' in error && error.code !== 'ENOENT') {
        throw error;
      }
    }
  }
}
