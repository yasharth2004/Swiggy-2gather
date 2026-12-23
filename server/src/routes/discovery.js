const express = require('express');
const { ok, fail, optionalAuth } = require('./auth');
const {
  getLocations,
  getFriends,
  getExperiences,
  getActivities,
  listPlans,
  toPlanSummary,
} = require('../data/store');
const { loadSwiggyConfig } = require('../integrations/swiggy/config');
const { SwiggyMcpClientManager } = require('../integrations/swiggy/client');
const { DineoutService } = require('../integrations/swiggy/dineoutService');
const { ScenesService } = require('../integrations/swiggy/scenesService');
const { defaultTraceStore } = require('../integrations/swiggy/traceStore');

const router = express.Router();

router.use(optionalAuth);

function createServices() {
  const config = loadSwiggyConfig();
  const manager = new SwiggyMcpClientManager({ config, traceStore: defaultTraceStore });
  return {
    dineout: new DineoutService(manager),
    scenes: new ScenesService(manager),
  };
}

router.get('/locations', (_req, res) => {
  return ok(res, getLocations());
});

router.get('/home', (req, res) => {
  const locationId = typeof req.query.locationId === 'string' ? req.query.locationId : '';
  const locations = getLocations();
  const location = locations.find((item) => item.id === locationId) || locations[0];
  const friends = getFriends();
  const plans = listPlans().map(toPlanSummary);
  const recommended = getExperiences().slice(0, 4);

  return ok(res, {
    location,
    friends,
    friendsFreeTonight: friends.filter((f) => f.availableTonight),
    plans,
    activePlans: plans,
    activities: getActivities(),
    recommended,
    suggestedExperiences: recommended,
  });
});

router.get('/experiences', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const platform = typeof req.query.platform === 'string' ? req.query.platform.trim().toLowerCase() : 'all';
  const budget = typeof req.query.budget === 'string' ? req.query.budget.trim() : 'all';
  const timeWindow = typeof req.query.timeWindow === 'string' ? req.query.timeWindow.trim() : 'all';
  const neighborhood = typeof req.query.neighborhood === 'string' ? req.query.neighborhood.trim() : '';
  const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
  const pageSize = Math.max(1, Math.min(100, Number.parseInt(String(req.query.pageSize || '20'), 10) || 20));

  const traceUserId = req.user?.id || 'u-aarav';
  const { dineout, scenes } = createServices();
  const collected = [];

  if (platform === 'all' || platform === 'dineout') {
    try {
      const dRes = await dineout.searchRestaurants(traceUserId, { query: q, location: neighborhood });
      if (Array.isArray(dRes.data)) collected.push(...dRes.data);
    } catch {
      // Partial failure resilience: continue with other provider
    }
  }

  if (platform === 'all' || platform === 'scenes') {
    try {
      const sRes = q
        ? await scenes.searchEvents(traceUserId, { query: q, location: neighborhood })
        : await scenes.discoverEvents(traceUserId, { location: neighborhood });
      if (Array.isArray(sRes.data)) collected.push(...sRes.data);
    } catch {
      // Partial failure resilience
    }
  }

  const filtered = collected.filter((item) => {
    if (budget === 'under500' && item.pricePerPerson >= 500) return false;
    if (budget === '500to800' && (item.pricePerPerson < 500 || item.pricePerPerson > 800)) {
      return false;
    }
    if (budget === 'over800' && item.pricePerPerson <= 800) return false;
    if (timeWindow && timeWindow !== 'all' && item.timeWindow !== timeWindow) {
      return false;
    }
    if (neighborhood && item.neighborhood !== neighborhood) {
      return false;
    }
    if (!q) return true;
    return [
      item.title,
      item.venue,
      item.neighborhood,
      item.cuisineOrGenre,
      item.category,
      item.platform,
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return ok(res, {
    items,
    total: filtered.length,
    page,
    pageSize,
    hasMore: start + items.length < filtered.length,
  });
});

router.get('/experiences/:id', async (req, res) => {
  const id = String(req.params.id || '').trim();
  const traceUserId = req.user?.id || 'u-aarav';
  const existing = getExperiences().find((item) => item.id === id);
  const isScenes = id.startsWith('scenes:') || existing?.platform === 'Scenes';
  const { dineout, scenes } = createServices();

  try {
    const result = isScenes
      ? await scenes.getEventDetails(traceUserId, { eventId: id })
      : await dineout.getRestaurantDetails(traceUserId, { restaurantId: id });
    if (!result.data) {
      return fail(res, 404, 'NOT_FOUND', `Experience not found: ${id}`);
    }
    return ok(res, result.data);
  } catch {
    if (!existing) {
      return fail(res, 404, 'NOT_FOUND', `Experience not found: ${id}`);
    }
    return ok(res, existing);
  }
});

module.exports = router;
