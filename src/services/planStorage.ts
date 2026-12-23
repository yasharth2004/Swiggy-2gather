import { createSeedPlans } from '@/mocks/seedPlans';
import type { Plan } from '@/types';

const STORAGE_KEY = 'gather.demo.plans.v1';

/**
 * Isolated localStorage adapter for demo plans.
 * Safely handles SSR, private browsing quota limits, and corrupted JSON payloads.
 */
function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

let memoryFallback: Plan[] | null = null;

function readRawPlans(): Plan[] {
  if (!canUseStorage()) {
    if (!memoryFallback) {
      memoryFallback = createSeedPlans();
    }
    return memoryFallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedPlans();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = createSeedPlans();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    return parsed as Plan[];
  } catch {
    const seeded = createSeedPlans();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    } catch {
      // Ignore write failures in restricted browsing modes
    }
    return seeded;
  }
}

function writeRawPlans(plans: Plan[]): void {
  if (!canUseStorage()) {
    memoryFallback = plans;
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
  } catch {
    memoryFallback = plans;
  }
}

export const planStorage = {
  loadAll(): Plan[] {
    return readRawPlans();
  },

  saveAll(plans: Plan[]): void {
    writeRawPlans(plans);
  },

  getById(planId: string): Plan | undefined {
    return readRawPlans().find((plan) => plan.id === planId);
  },

  upsert(plan: Plan): Plan[] {
    const current = readRawPlans();
    const index = current.findIndex((item) => item.id === plan.id);
    const next =
      index === -1
        ? [plan, ...current]
        : current.map((item, idx) => (idx === index ? plan : item));
    writeRawPlans(next);
    return next;
  },

  reset(): Plan[] {
    const seeded = createSeedPlans();
    writeRawPlans(seeded);
    return seeded;
  },
};
