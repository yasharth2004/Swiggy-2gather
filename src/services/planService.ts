import { MOCK_CURRENT_USER, MOCK_EXPERIENCES, MOCK_FRIENDS } from '@/mocks';
import type { CreatePlanDraft, Friend, Plan, RsvpStatus } from '@/types';
import { apiClient, shouldUseMockServices } from './apiClient';
import type { MomentumAssessment, PlanService } from './contracts';
import {
  addChatMessage,
  createPlanFromDraft,
  inviteFriendsToPlan,
  lockPlanForCheckout,
  toggleVenueVote,
  updateParticipantRsvp,
} from './planEngine';
import { planStorage } from './planStorage';
import { realtimeClient } from './realtimeClient';

const createdByKey = new Map<string, Plan>();

/**
 * PlanService supporting both live REST API via apiClient and local mock fallback.
 */
export const planService: PlanService = {
  async listPlans(): Promise<Plan[]> {
    if (!shouldUseMockServices()) {
      return apiClient.get<Plan[]>('/plans');
    }
    return planStorage.loadAll();
  },

  async getPlanById(planId: string): Promise<Plan | undefined> {
    if (!shouldUseMockServices()) {
      try {
        return await apiClient.get<Plan>(`/plans/${encodeURIComponent(planId)}`);
      } catch {
        return undefined;
      }
    }
    return planStorage.getById(planId);
  },

  async createPlan(draft: CreatePlanDraft, idempotencyKey?: string): Promise<Plan> {
    if (!shouldUseMockServices()) {
      return apiClient.post<Plan>('/plans', draft, {
        idempotencyKey,
      });
    }

    if (idempotencyKey && createdByKey.has(idempotencyKey)) {
      return createdByKey.get(idempotencyKey)!;
    }
    const plan = createPlanFromDraft(
      draft,
      MOCK_CURRENT_USER,
      MOCK_FRIENDS,
      MOCK_EXPERIENCES
    );
    planStorage.upsert(plan);
    if (idempotencyKey) {
      createdByKey.set(idempotencyKey, plan);
    }
    realtimeClient.publish(`plan:${plan.id}`, 'plan.updated', plan);
    return plan;
  },

  async vote(
    planId: string,
    optionId: string,
    userId = MOCK_CURRENT_USER.id
  ): Promise<Plan | undefined> {
    if (!shouldUseMockServices()) {
      return apiClient.post<Plan>(`/plans/${encodeURIComponent(planId)}/votes`, {
        optionId,
      });
    }

    const current = planStorage.getById(planId);
    if (!current) return undefined;
    const updated = toggleVenueVote(current, optionId, userId);
    planStorage.upsert(updated);
    realtimeClient.publish(`plan:${planId}`, 'vote.updated', updated);
    return updated;
  },

  async changeRsvp(
    planId: string,
    rsvp: RsvpStatus,
    userId = MOCK_CURRENT_USER.id
  ): Promise<Plan | undefined> {
    if (!shouldUseMockServices()) {
      return apiClient.patch<Plan>(`/plans/${encodeURIComponent(planId)}/rsvp`, {
        status: rsvp,
      });
    }

    const current = planStorage.getById(planId);
    if (!current) return undefined;
    const updated = updateParticipantRsvp(current, userId, rsvp);
    planStorage.upsert(updated);
    realtimeClient.publish(`plan:${planId}`, 'rsvp.updated', updated);
    return updated;
  },

  async sendMessage(
    planId: string,
    text: string,
    sender: Friend = MOCK_CURRENT_USER
  ): Promise<Plan | undefined> {
    if (!shouldUseMockServices()) {
      const res = await apiClient.post<{ message: unknown; plan: Plan }>(
        `/plans/${encodeURIComponent(planId)}/messages`,
        { text }
      );
      return res.plan;
    }

    const current = planStorage.getById(planId);
    if (!current) return undefined;
    const updated = addChatMessage(current, sender, text);
    planStorage.upsert(updated);
    realtimeClient.publish(`plan:${planId}`, 'chat.message', updated);
    return updated;
  },

  async inviteFriends(planId: string, friendsToAdd: Friend[]): Promise<Plan | undefined> {
    if (!shouldUseMockServices()) {
      return apiClient.post<Plan>(`/plans/${encodeURIComponent(planId)}/invites`, {
        friendIds: friendsToAdd.map((f) => f.id),
        friends: friendsToAdd,
      });
    }

    const current = planStorage.getById(planId);
    if (!current) return undefined;
    const updated = inviteFriendsToPlan(current, friendsToAdd);
    planStorage.upsert(updated);
    realtimeClient.publish(`plan:${planId}`, 'plan.updated', updated);
    return updated;
  },

  async confirmForCheckout(
    planId: string,
    winnerOptionId?: string
  ): Promise<Plan | undefined> {
    if (!shouldUseMockServices()) {
      return apiClient.post<Plan>(`/plans/${encodeURIComponent(planId)}/lock`, {
        winnerOptionId,
      });
    }

    const current = planStorage.getById(planId);
    if (!current) return undefined;
    const updated = lockPlanForCheckout(current, winnerOptionId);
    planStorage.upsert(updated);
    realtimeClient.publish(`plan:${planId}`, 'plan.updated', updated);
    return updated;
  },

  async markPlanConfirmed(planId: string): Promise<Plan | undefined> {
    if (!shouldUseMockServices()) {
      return this.getPlanById(planId);
    }

    const current = planStorage.getById(planId);
    if (!current) return undefined;
    const updated: Plan = {
      ...current,
      status: 'confirmed',
      statusLabel: 'Spot locked',
      updatedAt: new Date().toISOString(),
    };
    planStorage.upsert(updated);
    realtimeClient.publish(`plan:${planId}`, 'booking.confirmed', updated);
    return updated;
  },

  async getMomentum(planId: string): Promise<MomentumAssessment | undefined> {
    if (!shouldUseMockServices()) {
      return apiClient.get<MomentumAssessment>(
        `/plans/${encodeURIComponent(planId)}/momentum`
      );
    }
    return undefined;
  },

  async nudgePlan(
    planId: string,
    params?: { targetUserId?: string; reason?: string }
  ): Promise<{ nudged: boolean; targetUserId: string | null; timestamp: string }> {
    if (!shouldUseMockServices()) {
      return apiClient.post(`/plans/${encodeURIComponent(planId)}/nudge`, params ?? {});
    }
    return {
      nudged: true,
      targetUserId: params?.targetUserId ?? null,
      timestamp: new Date().toISOString(),
    };
  },

  async resetDemoPlans(): Promise<Plan[]> {
    createdByKey.clear();
    if (!shouldUseMockServices()) {
      return this.listPlans();
    }
    return planStorage.reset();
  },
};
