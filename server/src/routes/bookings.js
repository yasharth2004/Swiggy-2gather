const crypto = require('node:crypto');
const express = require('express');
const { ok, fail, requireAuth } = require('./auth');
const {
  listBookings,
  getBookingByReference,
  upsertBooking,
  getPlanById,
  upsertPlan,
  getIdempotent,
  setIdempotent,
} = require('../data/store');
const { broadcast } = require('../ws/realtime');

const router = express.Router();

router.use(requireAuth);

router.get('/', (_req, res) => {
  return ok(res, listBookings());
});

router.get('/:reference', (req, res) => {
  const booking = getBookingByReference(req.params.reference);
  if (!booking) {
    return fail(res, 404, 'NOT_FOUND', `Booking not found: ${req.params.reference}`);
  }
  return ok(res, booking);
});

router.post('/', (req, res) => {
  const idempotencyKey = req.header('Idempotency-Key');
  if (idempotencyKey) {
    const cached = getIdempotent('bookings:create', idempotencyKey);
    if (cached) {
      return ok(res, cached, 200);
    }
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  if (!body.planId) {
    return fail(res, 400, 'VALIDATION_ERROR', 'planId is required to confirm a booking.');
  }

  const members = Array.isArray(body.members)
    ? body.members
    : [{ id: req.user.id, name: req.user.name, avatarUrl: req.user.avatarUrl, paid: true }];
  const paidCount = members.filter((m) => m.paid).length;
  const reference = `GTH-${crypto.randomInt(1000, 9999)}`;

  const booking = {
    id: `bk-${crypto.randomBytes(4).toString('hex')}`,
    reference,
    planId: body.planId,
    planTitle: body.planTitle || 'Gather group plan',
    experienceId: body.experienceId || 'exp-indie-music',
    experienceTitle: body.experienceTitle || 'Indie Live Music Night',
    venue: body.venue || 'Indiranagar Social',
    platform: body.platform || 'Scenes',
    dateLabel: body.dateLabel || 'Sat, 19 Dec · 7:30 PM',
    imageUrl: body.imageUrl || '/assets/venue-rooftop-live-music.jpg',
    amountPaid: Number(body.amountPaid) || 449,
    paymentMethodLabel: body.paymentMethodLabel || 'UPI · Demo Sandbox',
    paidCount,
    totalSpots: members.length,
    members,
    status: 'confirmed',
    dinnerAddonAdded: false,
    createdAt: new Date().toISOString(),
    simulatedPayment: true,
  };

  const saved = upsertBooking(booking);

  const plan = getPlanById(body.planId);
  if (plan) {
    plan.status = 'confirmed';
    plan.statusLabel = 'Spot locked';
    plan.updatedAt = new Date().toISOString();
    const updatedPlan = upsertPlan(plan);
    broadcast(`plan:${updatedPlan.id}`, 'booking.confirmed', { booking: saved, plan: updatedPlan });
  } else {
    broadcast(`plan:${body.planId}`, 'booking.confirmed', { booking: saved });
  }

  if (idempotencyKey) {
    setIdempotent('bookings:create', idempotencyKey, saved);
  }
  broadcast('analytics:admin', 'analytics.updated', { reason: 'booking.confirmed', reference: saved.reference });

  return ok(res, saved, 201);
});

router.patch('/:reference/addon', (req, res) => {
  const existing = getBookingByReference(req.params.reference);
  if (!existing) {
    return fail(res, 404, 'NOT_FOUND', `Booking not found: ${req.params.reference}`);
  }
  const hasExplicit = typeof req.body?.dinnerAddonAdded === 'boolean';
  const updated = upsertBooking({
    ...existing,
    dinnerAddonAdded: hasExplicit ? req.body.dinnerAddonAdded : !existing.dinnerAddonAdded,
  });
  broadcast('analytics:admin', 'analytics.updated', { reason: 'booking.addon', reference: updated.reference });
  return ok(res, updated);
});

module.exports = router;
