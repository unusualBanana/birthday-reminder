import type { MessageQueueInterface, MessageRepositoryInterface } from '@/application';
import type { BirthdayEventRepositoryInterface } from '@/application/interfaces/birthday-event-repository.interface';
import type { EventSchedulerInterface } from '@/application/interfaces/event-scheduler.interface';
import { BirthdayEvent } from '@/domain/entities/birthday-event.entity';
import { BirthdayMessage } from '@/domain/entities/birthday-message.entity';
import type { User } from '@/domain/entities/user.entity';
// biome-ignore lint/style/useImportType: BirthdayEventCalculatorService is used for method calls, not just types
import { BirthdayEventCalculatorService } from './birthday-event-calculator.service';

export class EventBirthdaySchedulerService {
  constructor(
    private readonly eventRepository: BirthdayEventRepositoryInterface,
    private readonly eventScheduler: EventSchedulerInterface,
    private readonly eventCalculator: BirthdayEventCalculatorService,
    private readonly messageRepository: MessageRepositoryInterface,
    private readonly messageQueue: MessageQueueInterface,
    private readonly idGenerator: () => string = () => crypto.randomUUID()
  ) {}

  async onUserCreated(user: User): Promise<void> {
    if (!user.isActive) {
      return;
    }

    const birthdayEvent = this.eventCalculator.calculateNextBirthdayEvent(user);

    await this.eventRepository.save(birthdayEvent);
    await this.eventScheduler.scheduleEvent(birthdayEvent);

    console.log(
      `🎂 Scheduled birthday event for user ${user.fullName} at ${birthdayEvent.nextBirthdayAt.toISOString()}`
    );
  }
  async onUserUpdated(user: User): Promise<void> {
    const existingEvent = await this.eventRepository.findByUserId(user.id);

    if (!user.isActive) {
      if (existingEvent) {
        await this.cancelUserBirthdayEvent(user.id);
      }
      return;
    }

    const newBirthdayEvent = this.eventCalculator.calculateNextBirthdayEvent(user);

    if (existingEvent) {
      const needsUpdate = this.doesEventNeedUpdate(existingEvent, newBirthdayEvent);

      if (needsUpdate) {
        await this.eventScheduler.cancelEvent(existingEvent.id);
        await this.eventRepository.deleteByUserId(user.id);

        await this.eventRepository.save(newBirthdayEvent);
        await this.eventScheduler.scheduleEvent(newBirthdayEvent);

        console.log(`🔄 Rescheduled birthday event for user ${user.fullName}`);
      }
    } else {
      await this.eventRepository.save(newBirthdayEvent);
      await this.eventScheduler.scheduleEvent(newBirthdayEvent);

      console.log(`✨ Created new birthday event for user ${user.fullName}`);
    }
  }

  async onUserDeleted(userId: string): Promise<void> {
    await this.cancelUserBirthdayEvent(userId);
  }

  async processBirthdayEvents(): Promise<void> {
    console.log('🎂 Processing birthday events...');

    const eventsToProcess = await this.eventScheduler.getEventsToProcess();

    if (eventsToProcess.length === 0) {
      console.log('No birthday events due for processing.');
      return;
    }

    console.log(`Found ${eventsToProcess.length} birthday events to process`);

    for (const event of eventsToProcess) {
      await this.processSingleBirthdayEvent(event);
    }

    // Process any overdue events as recovery
    await this.processOverdueEvents();

    console.log('✅ Birthday event processing completed');
  }

  private async processSingleBirthdayEvent(event: BirthdayEvent): Promise<void> {
    try {
      console.log(`🎉 Processing birthday for ${event.getUserFullName()}`);

      // Mark event as processing
      const processingEvent = event.markAsProcessing();
      await this.eventRepository.update(processingEvent);
      await this.eventScheduler.updateEvent(event.id, processingEvent);

      // Check if user already has a birthday message sent today
      const today = new Date().toISOString().split('T')[0];
      const existingMessages = await this.messageRepository.findByUserId(event.userId);
      const alreadySentToday = existingMessages.some(
        m => m.scheduledAt.toISOString().split('T')[0] === today && m.status === 'sent'
      );

      if (alreadySentToday) {
        console.log(`User ${event.getUserFullName()} already received birthday message today`);

        // Mark event as completed and schedule next year
        await this.completeEventAndScheduleNext(processingEvent);
        return;
      }

      // Create and queue birthday message
      const message = this.createBirthdayMessage(event, new Date());
      await this.messageRepository.save(message);
      await this.messageQueue.sendMessage({
        messageId: message.id,
        userId: message.userId,
        type: 'birthday',
      });

      console.log(`✉️ Queued birthday message for ${event.getUserFullName()}`);

      // Mark event as completed and schedule next year
      await this.completeEventAndScheduleNext(processingEvent);
    } catch (error) {
      console.error(`❌ Error processing birthday event for ${event.getUserFullName()}:`, error);

      // Mark event as failed
      const failedEvent = event.markAsFailed();
      await this.eventRepository.update(failedEvent);
      await this.eventScheduler.updateEvent(event.id, failedEvent);
    }
  }

  private async completeEventAndScheduleNext(event: BirthdayEvent): Promise<void> {
    // Mark current event as completed
    const completedEvent = event.markAsCompleted();
    await this.eventRepository.update(completedEvent);

    // Remove from scheduler
    await this.eventScheduler.cancelEvent(event.id);

    // Schedule next year's birthday
    const nextYearEvent = this.eventCalculator.calculateNextYearBirthdayEvent(event);
    await this.eventRepository.save(nextYearEvent);
    await this.eventScheduler.scheduleEvent(nextYearEvent);

    console.log(`📅 Scheduled next year's birthday for ${event.getUserFullName()}`);
  }

  private async processOverdueEvents(): Promise<void> {
    const currentTime = new Date();
    const overdueEvents = await this.eventRepository.findOverdueEvents(currentTime);

    if (overdueEvents.length > 0) {
      console.log(`🚨 Found ${overdueEvents.length} overdue birthday events`);

      for (const event of overdueEvents) {
        console.log(`⚠️ Processing overdue birthday for ${event.getUserFullName()}`);
        await this.processSingleBirthdayEvent(event);
      }
    }
  }

  private async cancelUserBirthdayEvent(userId: string): Promise<void> {
    const event = await this.eventRepository.findByUserId(userId);

    if (event) {
      await this.eventScheduler.cancelEvent(event.id);
      await this.eventRepository.deleteByUserId(userId);

      console.log(`🚫 Cancelled birthday event for user ${event.getUserFullName()}`);
    }
  }

  private doesEventNeedUpdate(existing: BirthdayEvent, newEvent: BirthdayEvent): boolean {
    // Compare relevant fields that might have changed
    return (
      existing.userFirstName !== newEvent.userFirstName ||
      existing.userLastName !== newEvent.userLastName ||
      existing.userTimezone !== newEvent.userTimezone ||
      existing.nextBirthdayAt.getTime() !== newEvent.nextBirthdayAt.getTime()
    );
  }

  private createBirthdayMessage(event: BirthdayEvent, scheduledTime: Date): BirthdayMessage {
    return BirthdayMessage.createForUser(
      this.idGenerator(),
      event.userId,
      event.userFirstName,
      event.userLastName,
      scheduledTime
    );
  }

  async getEventStatistics(): Promise<{
    scheduled: number;
    processing: number;
    completed: number;
    failed: number;
  }> {
    const [scheduled, processing, completed, failed] = await Promise.all([
      this.eventRepository.countByStatus('scheduled'),
      this.eventRepository.countByStatus('processing'),
      this.eventRepository.countByStatus('completed'),
      this.eventRepository.countByStatus('failed'),
    ]);

    return { scheduled, processing, completed, failed };
  }

  async getScheduledEvents(): Promise<BirthdayEvent[]> {
    return this.eventRepository.findByStatus('scheduled');
  }

  async cleanupFailedEvents(): Promise<void> {
    const failedEvents = await this.eventRepository.findByStatus('failed');

    console.log(`🧹 Cleaning up ${failedEvents.length} failed events`);

    for (const event of failedEvents) {
      try {
        // Recreate the event as scheduled
        const rescheduledEvent = BirthdayEvent.createForUser(
          this.idGenerator(),
          event.userId,
          event.userFirstName,
          event.userLastName,
          event.userTimezone,
          event.nextBirthdayAt
        );

        // Remove failed event
        await this.eventRepository.deleteById(event.id);

        // Add rescheduled event
        await this.eventRepository.save(rescheduledEvent);
        await this.eventScheduler.scheduleEvent(rescheduledEvent);

        console.log(`♻️ Rescheduled failed event for ${event.getUserFullName()}`);
      } catch (error) {
        console.error(`❌ Failed to reschedule event for ${event.getUserFullName()}:`, error);
      }
    }
  }
}
