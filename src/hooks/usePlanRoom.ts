import { useCallback, useEffect, useState } from 'react';
import { chatService, planService, realtimeClient } from '@/services';
import type { Friend, Plan, PlanChatMessage, RsvpStatus } from '@/types';

export function usePlanRoom(planId: string | undefined) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!planId) {
      setPlan(null);
      setIsLoaded(true);
      return;
    }

    let active = true;
    setIsLoaded(false);

    void planService
      .getPlanById(planId)
      .then((found) => {
        if (!active) return;
        setPlan(found ?? null);
        setIsLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setPlan(null);
        setIsLoaded(true);
      });

    const unsubscribe = realtimeClient.subscribe<unknown>(`plan:${planId}`, (envelope) => {
      if (!active) return;

      if (envelope.event === 'chat.message') {
        const payload = envelope.payload as PlanChatMessage | Plan | undefined;
        if (payload && 'messages' in payload && Array.isArray(payload.messages)) {
          setPlan(payload);
          return;
        }
        if (payload && 'id' in payload && 'text' in payload) {
          setPlan((prev) => {
            if (!prev) return prev;
            if (prev.messages.some((m) => m.id === payload.id)) return prev;
            return { ...prev, messages: [...prev.messages, payload] };
          });
          return;
        }
      }

      if (envelope.event === 'booking.confirmed') {
        const payload = envelope.payload as { plan?: Plan } | Plan | undefined;
        if (payload && 'plan' in payload && payload.plan) {
          setPlan(payload.plan);
          return;
        }
        if (payload && 'voteOptions' in payload) {
          setPlan(payload);
          return;
        }
      }

      const planPayload = envelope.payload as Plan | undefined;
      if (planPayload && 'voteOptions' in planPayload && Array.isArray(planPayload.participants)) {
        setPlan(planPayload);
        return;
      }

      // Fallback refetch if payload isn't a full plan DTO
      void planService.getPlanById(planId).then((latest) => {
        if (active && latest) setPlan(latest);
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [planId]);

  const voteForOption = useCallback(
    async (optionId: string) => {
      if (!planId) return;
      const updated = await planService.vote(planId, optionId);
      if (updated) setPlan(updated);
    },
    [planId]
  );

  const changeRsvp = useCallback(
    async (status: RsvpStatus) => {
      if (!planId) return;
      const updated = await planService.changeRsvp(planId, status);
      if (updated) setPlan(updated);
    },
    [planId]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      if (!planId) return;
      const created = await chatService.sendMessage(planId, text);
      if (created) {
        setPlan((prev) => {
          if (!prev) return prev;
          if (prev.messages.some((m) => m.id === created.id)) return prev;
          return { ...prev, messages: [...prev.messages, created] };
        });
      }
    },
    [planId]
  );

  const inviteFriends = useCallback(
    async (friends: Friend[]) => {
      if (!planId) return;
      const updated = await planService.inviteFriends(planId, friends);
      if (updated) setPlan(updated);
    },
    [planId]
  );

  const nudgePlan = useCallback(
    async (params?: { targetUserId?: string; reason?: string }) => {
      if (!planId) return undefined;
      return planService.nudgePlan(planId, params);
    },
    [planId]
  );

  const confirmAndLock = useCallback(
    async (winnerOptionId?: string) => {
      if (!planId) return undefined;
      const updated = await planService.confirmForCheckout(planId, winnerOptionId);
      if (updated) setPlan(updated);
      return updated;
    },
    [planId]
  );

  return {
    plan,
    isLoaded,
    voteForOption,
    changeRsvp,
    sendMessage,
    inviteFriends,
    nudgePlan,
    confirmAndLock,
  };
}
