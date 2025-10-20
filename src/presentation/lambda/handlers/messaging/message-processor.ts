/**
 * Message Processor Lambda Handler
 * SQS triggered function - processes birthday messages
 */
import type { SQSEvent, SQSRecord } from '../../types/api-gateway.types';
import { getProvider } from '@/infrastructure/factory';

export async function handler(event: SQSEvent): Promise<void> {
  console.log(`Processing ${event.Records.length} messages from SQS`);
  
  try {
    // Get infrastructure provider
    const provider = getProvider();
    
    // Get message delivery service
    const messageDeliveryService = provider.getMessageDeliveryService();
    
    // Process each message record
    const promises = event.Records.map(async (record: SQSRecord) => {
      try {
        console.log(`Processing message: ${record.messageId}`);
        
        // Parse the message body
        const messageData = JSON.parse(record.body);
        
        // Extract messageId from the message data
        const messageId = messageData.messageId || messageData.id;
        
        if (!messageId) {
          throw new Error(`Message ID not found in SQS record: ${record.messageId}`);
        }
        
        // Process the message using the service
        await messageDeliveryService.processMessage(messageId);
        
        console.log(`Successfully processed message: ${messageId}`);
      } catch (error) {
        console.error(`Failed to process SQS record: ${record.messageId}`, error);
        
        // Re-throw error to send message to DLQ after retries
        throw error;
      }
    });
    
    // Wait for all messages to be processed
    await Promise.all(promises);
    
    console.log('All SQS messages processed successfully');
  } catch (error) {
    console.error('SQS message processing failed', error);
    
    // Re-throw error to let Lambda handle the retry
    throw error;
  }
}