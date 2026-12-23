const express = require('express');
const { ok, requireAuth, requireAdmin } = require('./auth');
const { createAnalyticsSnapshot } = require('../data/store');

const router = express.Router();

router.get('/analytics', requireAuth, requireAdmin, (req, res) => {
  const range = typeof req.query.range === 'string' ? req.query.range : '30d';
  return ok(res, createAnalyticsSnapshot(range));
});

module.exports = router;
