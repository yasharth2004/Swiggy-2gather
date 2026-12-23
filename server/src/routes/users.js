const express = require('express');
const { ok, fail, requireAuth } = require('./auth');
const {
  getFriends,
  getPresence,
  updatePresence,
  getPreferences,
  updatePreferences,
  getSavedIds,
  addSavedId,
  removeSavedId,
} = require('../data/store');
const { broadcast } = require('../ws/realtime');

const router = express.Router();

router.use(requireAuth);

router.get('/me', (req, res) => {
  return ok(res, req.user);
});

router.get('/me/friends', (req, res) => {
  const friends = getFriends().filter((friend) => friend.id !== req.user.id);
  return ok(res, friends);
});

router.get('/me/presence', (req, res) => {
  return ok(res, getPresence(req.user.id));
});

router.patch('/me/presence', (req, res) => {
  const patch = req.body && typeof req.body === 'object' ? req.body : {};
  const updated = updatePresence(req.user.id, patch);
  const neighborhoodChannel = `presence:${String(updated.neighborhood || 'indiranagar').toLowerCase()}`;
  broadcast(neighborhoodChannel, 'presence.changed', updated);
  return ok(res, updated);
});

router.get('/me/preferences', (req, res) => {
  return ok(res, getPreferences(req.user.id));
});

router.patch('/me/preferences', (req, res) => {
  const patch = req.body && typeof req.body === 'object' ? req.body : {};
  return ok(res, updatePreferences(req.user.id, patch));
});

router.get('/me/saved', (req, res) => {
  return ok(res, { ids: getSavedIds(req.user.id) });
});

router.post('/me/saved', (req, res) => {
  const experienceId = typeof req.body?.experienceId === 'string' ? req.body.experienceId.trim() : '';
  if (!experienceId) {
    return fail(res, 400, 'VALIDATION_ERROR', 'experienceId is required.');
  }
  const ids = addSavedId(req.user.id, experienceId);
  return ok(res, { saved: true, ids }, 201);
});

router.delete('/me/saved/:experienceId', (req, res) => {
  const experienceId = String(req.params.experienceId || '').trim();
  const ids = removeSavedId(req.user.id, experienceId);
  return ok(res, { saved: false, ids });
});

module.exports = router;
