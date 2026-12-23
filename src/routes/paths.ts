export const ROUTES = {
  LANDING: '/',
  LOGIN: '/login',
  HOME: '/home',
  EXPLORE: '/explore',
  CREATE_PLAN: '/plans/new',
  PLAN_ROOM: '/plans/saturday-night-out',
  PLAN_ROOM_BY_ID: '/plans/:planId',
  GROUP_CHECKOUT: '/checkout',
  GROUP_CHECKOUT_BY_PLAN: '/checkout/:planId',
  BOOKING_CONFIRMATION: '/booking/confirmed',
  BOOKING_BY_ID: '/bookings/:id',
  PROFILE: '/profile',
  ADMIN_ANALYTICS: '/admin/analytics',
  DESIGN_SYSTEM: '/design-system',
} as const;

export function buildPlanRoomPath(planId: string): string {
  return `/plans/${encodeURIComponent(planId)}`;
}

export function buildCheckoutPath(planId: string): string {
  return `/checkout/${encodeURIComponent(planId)}`;
}

export function buildBookingPath(bookingRef: string, planId?: string): string {
  const base = `/bookings/${encodeURIComponent(bookingRef)}`;
  return planId ? `${base}?plan=${encodeURIComponent(planId)}` : base;
}

export function buildCreatePlanPath(experienceId?: string): string {
  return experienceId
    ? `${ROUTES.CREATE_PLAN}?experience=${encodeURIComponent(experienceId)}`
    : ROUTES.CREATE_PLAN;
}

export function buildExplorePath(params?: { city?: string; q?: string }): string {
  if (!params) return ROUTES.EXPLORE;
  const search = new URLSearchParams();
  if (params.city) search.set('city', params.city);
  if (params.q) search.set('q', params.q);
  const qs = search.toString();
  return qs ? `${ROUTES.EXPLORE}?${qs}` : ROUTES.EXPLORE;
}
