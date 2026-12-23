'use strict';

const BOOKING_STATES = Object.freeze({
  DRAFT: 'draft',
  AWAITING_CONFIRMATION: 'awaiting_confirmation',
  PROCESSING: 'processing',
  PENDING_PAYMENT: 'pending_payment',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
  UNKNOWN: 'unknown',
});

/**
 * Valid state transitions for both demo and live Swiggy bookings.
 * A timeout after a write operation transitions to UNKNOWN so callers
 * reconcile via provider status tools before allowing a retry.
 */
const ALLOWED_TRANSITIONS = Object.freeze({
  draft: new Set(['awaiting_confirmation', 'failed']),
  awaiting_confirmation: new Set(['processing', 'draft', 'failed']),
  processing: new Set(['pending_payment', 'confirmed', 'failed', 'unknown']),
  pending_payment: new Set(['confirmed', 'failed', 'unknown']),
  unknown: new Set(['pending_payment', 'confirmed', 'failed']),
  confirmed: new Set([]),
  failed: new Set(['draft', 'awaiting_confirmation']),
});

function canTransition(fromState, toState) {
  const allowed = ALLOWED_TRANSITIONS[fromState];
  return allowed instanceof Set && allowed.has(toState);
}

/**
 * Check whether the authenticated user is the plan organizer (host).
 * Only the organizer may initiate a live Swiggy booking with their own linked account.
 *
 * @param {object|null|undefined} plan
 * @param {string} userId
 * @returns {boolean}
 */
function isPlanOrganizer(plan, userId) {
  if (!plan || !userId || !Array.isArray(plan.participants)) return false;
  return plan.participants.some((p) => p && p.friendId === userId && p.isHost === true);
}

/**
 * Map a raw provider booking/order status into a canonical internal booking state.
 * @param {string|null|undefined} rawStatus
 * @returns {string}
 */
function mapProviderStatus(rawStatus) {
  const normalized = String(rawStatus || '').trim().toLowerCase();
  if (['confirmed', 'completed', 'booked', 'success', 'succeeded'].includes(normalized)) {
    return BOOKING_STATES.CONFIRMED;
  }
  if (['pending_payment', 'awaiting_payment', 'payment_pending', 'created'].includes(normalized)) {
    return BOOKING_STATES.PENDING_PAYMENT;
  }
  if (['processing', 'in_progress', 'pending'].includes(normalized)) {
    return BOOKING_STATES.PROCESSING;
  }
  if (['failed', 'cancelled', 'canceled', 'rejected', 'expired'].includes(normalized)) {
    return BOOKING_STATES.FAILED;
  }
  return BOOKING_STATES.UNKNOWN;
}

module.exports = {
  BOOKING_STATES,
  ALLOWED_TRANSITIONS,
  canTransition,
  isPlanOrganizer,
  mapProviderStatus,
};
