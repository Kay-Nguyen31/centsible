export type ChatMessage = {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: number;
};

// Singleton to store messages in memory
// Note: This will be cleared when the server restarts.
let messages: ChatMessage[] = [];

export function getGroupMessages() {
  return messages;
}

export function addGroupMessage(msg: ChatMessage) {
  messages.push(msg);
  // Keep only the last 50 messages
  if (messages.length > 50) {
    messages = messages.slice(-50);
  }
  return messages;
}
