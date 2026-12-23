import { MOCK_CURRENT_USER } from '@/mocks';
import type { Friend, PlanChatMessage } from '@/types';
import { apiClient, shouldUseMockServices } from './apiClient';
import type { ChatService } from './contracts';
import { addChatMessage } from './planEngine';
import { planStorage } from './planStorage';
import { realtimeClient } from './realtimeClient';

interface MessagesPageResponse {
  items: PlanChatMessage[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
}

/**
 * ChatService supporting live REST API + WebSocket broadcast and mock fallback.
 */
export const chatService: ChatService = {
  async listMessages(
    planId: string,
    options?: { cursor?: string; limit?: number }
  ): Promise<PlanChatMessage[]> {
    if (!shouldUseMockServices()) {
      const response = await apiClient.get<MessagesPageResponse | PlanChatMessage[]>(
        `/plans/${encodeURIComponent(planId)}/messages`,
        {
          query: {
            cursor: options?.cursor,
            limit: options?.limit ?? 50,
          },
        }
      );
      return Array.isArray(response) ? response : response.items ?? [];
    }
    return planStorage.getById(planId)?.messages ?? [];
  },

  async sendMessage(
    planId: string,
    text: string,
    sender: Friend = MOCK_CURRENT_USER,
    idempotencyKey?: string
  ): Promise<PlanChatMessage | undefined> {
    if (!shouldUseMockServices()) {
      const response = await apiClient.post<{ message: PlanChatMessage } | PlanChatMessage>(
        `/plans/${encodeURIComponent(planId)}/messages`,
        { text },
        { idempotencyKey }
      );
      if ('message' in response && response.message) {
        return response.message;
      }
      return response as PlanChatMessage;
    }

    const current = planStorage.getById(planId);
    if (!current) return undefined;

    const updated = addChatMessage(current, sender, text);
    if (updated === current) return undefined;

    planStorage.upsert(updated);
    const created = updated.messages[updated.messages.length - 1];
    realtimeClient.publish(`plan:${planId}`, 'chat.message', created);
    return created;
  },
};
