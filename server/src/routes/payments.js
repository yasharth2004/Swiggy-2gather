const crypto = require('node:crypto');
const express = require('express');
const { ok, fail, requireAuth } = require('./auth');
const {
  getPaymentMethods,
  calculateShare,
  getIdempotent,
  setIdempotent,
  savePayment,
  getPlanById,
  getExperiences,
} = require('../data/store');

const router = express.Router();

router.use(requireAuth);

router.get('/methods', (_req, res) => {
  return ok(res, getPaymentMethods());
});

router.post('/quote', (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  let baseAmount = Number(body.baseAmount ?? body.basePrice);
  let groupSize = Number(body.groupSize);

  if ((!Number.isFinite(baseAmount) || baseAmount <= 0) && body.planId) {
    const plan = getPlanById(body.planId);
    if (plan) {
      const winner =
        plan.voteOptions.find((o) => o.id === plan.winnerOptionId) || plan.voteOptions[0];
      if (winner) baseAmount = winner.pricePerPerson;
      if (!Number.isFinite(groupSize) || groupSize <= 0) {
        groupSize = plan.participants.length;
      }
    }
  }

  if ((!Number.isFinite(baseAmount) || baseAmount <= 0) && body.experienceId) {
    const exp = getExperiences().find((e) => e.id === body.experienceId);
    if (exp) baseAmount = exp.pricePerPerson;
  }

  return ok(
    res,
    calculateShare(
      Number.isFinite(baseAmount) && baseAmount > 0 ? baseAmount : 499,
      Number.isFinite(groupSize) && groupSize > 0 ? groupSize : 1
    )
  );
});

router.post('/intent', (req, res) => {
  const idempotencyKey = req.header('Idempotency-Key');
  if (idempotencyKey) {
    const cached = getIdempotent('payments:intent', idempotencyKey);
    if (cached) {
      return ok(res, cached, 200);
    }
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const planId = typeof body.planId === 'string' ? body.planId.trim() : '';
  const methodId = typeof body.methodId === 'string' ? body.methodId.trim() : 'upi-demo';
  const amount = Number(body.amount);

  if (!planId || !Number.isFinite(amount) || amount < 0) {
    return fail(res, 400, 'VALIDATION_ERROR', 'planId and non-negative amount are required.');
  }

  const txnSuffix = crypto.randomInt(1000, 9999);
  const payment = savePayment({
    id: `pay-${crypto.randomBytes(4).toString('hex')}`,
    transactionId: `SIM-TXN-${txnSuffix}`,
    planId,
    userId: req.user.id,
    amount,
    currency: 'INR',
    methodId,
    status: 'succeeded',
    simulated: true,
    paidAt: new Date().toISOString(),
    idempotencyKey: idempotencyKey || undefined,
  });

  if (idempotencyKey) {
    setIdempotent('payments:intent', idempotencyKey, payment);
  }

  return ok(res, payment, 201);
});

module.exports = router;
