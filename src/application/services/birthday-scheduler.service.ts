// biome-ignore lint/style/useImportType: EventBirthdaySchedulerService is used for method calls, not just types
import { EventBirthdaySchedulerService } from './event-birthday-scheduler.service';

export class BirthdaySchedulerService {
  constructor(private readonly eventBirthdayScheduler: EventBirthdaySchedulerService) {}

  async processBirthdayReminders(): Promise<void> {
    console.log('🎂 Starting event-driven birthday processing...');

    // Delegate to event-driven scheduler
    await this.eventBirthdayScheduler.processBirthdayEvents();

    console.log('✅ Event-driven birthday processing completed');
  }

  async processRecovery(): Promise<void> {
    console.log('🔄 Starting recovery processing...');

    // Cleanup and reschedule failed events
    await this.eventBirthdayScheduler.cleanupFailedEvents();

    console.log('✅ Recovery processing completed');
  }

  async getStatistics(): Promise<{
    scheduled: number;
    processing: number;
    completed: number;
    failed: number;
  }> {
    return this.eventBirthdayScheduler.getEventStatistics();
  }

  async getScheduledEvents() {
    return this.eventBirthdayScheduler.getScheduledEvents();
  }
}
