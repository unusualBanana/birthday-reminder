export interface MessageQueueInterface {
  sendMessage(message: unknown): Promise<void>;
}
