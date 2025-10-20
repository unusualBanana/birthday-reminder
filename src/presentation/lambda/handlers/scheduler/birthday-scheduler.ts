/**
 * Birthday Scheduler Lambda Handler
 * EventBridge triggered function - runs every 15 minutes
 */
import type { EventBridgeEvent } from '../../types/api-gateway.types';
import { getProvider } from '@/infrastructure/factory';

export async function handler(
  event: EventBridgeEvent<'Scheduled Event', Record<string, unknown>>
): Promise<void> {
  console.log('Birthday scheduler triggered', {
    timestamp: new Date().toISOString(),
    eventId: event.id,
    source: event.source,
  });
  
  try {
    // Get infrastructure provider
    const provider = getProvider();
    
    // Get birthday scheduler service
    const schedulerService = provider.getBirthdaySchedulerService();
    
    console.log('Processing birthday reminders...');
    
    // Process birthday reminders for all active timezones
    await schedulerService.processBirthdayReminders();
    
    console.log('Processing recovery for failed messages...');
    
    // Process recovery (re-queue failed messages)
    await schedulerService.processRecovery();
    
    console.log('Birthday scheduler completed successfully');
  } catch (error) {
    console.error('Birthday scheduler failed', error);
    
    // Re-throw error to let Lambda handle the retry
    throw error;
  }
}