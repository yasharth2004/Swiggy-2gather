'use strict';

const express = require('express');
const { ok, fail, requireAuth } = require('./auth');
const { loadSwiggyConfig } = require('../integrations/swiggy/config');
const {
  hashSessionKey,
  createAuthorizationRequest,
  exchangeAuthorizationCode,
  getConnectionStatus,
  disconnectUser,
} = require('../integrations/swiggy/oauth');
const { defaultTraceStore } = require('../integrations/swiggy/traceStore');
const { SwiggyMcpError } = require('../integrations/swiggy/errors');
const { SwiggyMcpClientManager } = require('../integrations/swiggy/client');
const { DineoutService } = require('../integrations/swiggy/dineoutService');
const { ScenesService } = require('../integrations/swiggy/scenesService');
const { getAssistantRecommendations } = require('../integrations/swiggy/planAssistantService');
const { ALLOWED_TOOLS } = require('../integrations/swiggy/toolRegistry');

const router = express.Router();

/**
 * Derive the frontend MCP Connection Pill state & label.
 * Labels:
 * - Live Swiggy MCP
 * - Schema-Matched Fallback
 * - Connecting
 * - Reconnect Required
 */
function resolvePillState(config, oauthStatus) {
  if (config.isMock) {
    return { state: 'fallback', label: 'Schema-Matched Fallback' };
  }
  if (oauthStatus.connected) {
    return { state: 'live', label: 'Live Swiggy MCP' };
  }
  if (oauthStatus.expiresAt) {
    return { state: 'reconnect_required', label: 'Reconnect Required' };
  }
  return { state: 'fallback', label: 'Schema-Matched Fallback' };
}

/**
 * GET /api/v1/integrations/swiggy/status
 * Returns sanitized connection status for the MCP Connection Pill & Profile card.
 * Never exposes access or refresh tokens.
 */
router.get('/swiggy/status', requireAuth, (req, res) => {
  const config = loadSwiggyConfig();
  const sessionKey = hashSessionKey(req.authToken);
  const oauthStatus = getConnectionStatus(sessionKey);
  const pill = resolvePillState(config, oauthStatus);

  return ok(res, {
    mode: config.mode,
    connectionState: pill.state,
    label: pill.label,
    connected: oauthStatus.connected,
    expiresAt: oauthStatus.expiresAt,
    scope: oauthStatus.scope,
    traceCount: defaultTraceStore.count({ userId: req.user.id }),
    servers: {
      dineout: { configured: Boolean(config.servers.dineout.url) || config.isMock },
      scenes: { configured: Boolean(config.servers.scenes.url) || config.isMock },
    },
  });
});

/**
 * GET /api/v1/integrations/swiggy/connect
 * Initiates a PKCE (S256) OAuth 2.1 authorization flow bound to the current app session.
 */
router.get('/swiggy/connect', requireAuth, (req, res) => {
  const config = loadSwiggyConfig();
  if (config.isMock) {
    return fail(
      res,
      400,
      'SWIGGY_MOCK_MODE',
      'Live Swiggy OAuth is disabled while SWIGGY_MCP_MODE=mock. Configure SWIGGY_MCP_MODE and OAuth env vars to connect.'
    );
  }

  try {
    const authRequest = createAuthorizationRequest(config, req.user.id, req.authToken);
    return ok(res, {
      authorizeUrl: authRequest.authorizeUrl,
      expiresInSeconds: authRequest.expiresInSeconds,
    });
  } catch (err) {
    if (err instanceof SwiggyMcpError) {
      return fail(res, err.status, err.code, err.message);
    }
    return fail(res, 500, 'SWIGGY_OAUTH_ERROR', 'Failed to initiate Swiggy OAuth flow.');
  }
});

/**
 * GET /api/v1/integrations/swiggy/callback
 * Validates single-use state + PKCE verifier, exchanges authorization code for tokens.
 * Tokens remain strictly server-side; never returned to the browser.
 */
router.get('/swiggy/callback', async (req, res) => {
  const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
  const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
  const oauthError = typeof req.query.error === 'string' ? req.query.error.trim() : '';

  if (oauthError) {
    return fail(res, 400, 'SWIGGY_OAUTH_DENIED', `Swiggy authorization denied: ${oauthError}`);
  }
  if (!code || !state) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Both code and state query parameters are required.');
  }

  const config = loadSwiggyConfig();
  try {
    const result = await exchangeAuthorizationCode(config, code, state);
    return ok(res, { connected: result.connected, mode: config.mode });
  } catch (err) {
    if (err instanceof SwiggyMcpError) {
      return fail(res, err.status, err.code, err.message);
    }
    return fail(res, 502, 'SWIGGY_OAUTH_ERROR', 'Failed to complete Swiggy OAuth callback.');
  }
});

/**
 * POST /api/v1/integrations/swiggy/disconnect
 * Removes Swiggy OAuth tokens bound to the current app session.
 */
router.post('/swiggy/disconnect', requireAuth, (req, res) => {
  const sessionKey = hashSessionKey(req.authToken);
  disconnectUser(sessionKey);
  return ok(res, { connected: false, disconnected: true });
});

/**
 * GET /api/v1/integrations/swiggy/traces
 * Returns sanitized MCP trace entries (no tokens, private account data, or payment details).
 */
router.get('/swiggy/traces', requireAuth, (req, res) => {
  const limit = Number.parseInt(String(req.query.limit || '50'), 10) || 50;
  const server = typeof req.query.server === 'string' ? req.query.server.trim().toLowerCase() : 'all';
  const includeAll = req.user.role === 'admin' && req.query.scope === 'all';
  const items = defaultTraceStore.list({
    userId: req.user.id,
    includeAll,
    server,
    limit,
  });

  return ok(res, {
    items,
    total: defaultTraceStore.count({ userId: req.user.id, includeAll }),
    mode: loadSwiggyConfig().mode,
  });
});

/**
 * GET /api/v1/integrations/swiggy/dineout/restaurants/:id/slots
 * Fetches live or mock-mode time slots for a Dineout restaurant.
 * Cached slots are never treated as guaranteed availability.
 */
router.get('/swiggy/dineout/restaurants/:id/slots', requireAuth, async (req, res) => {
  const restaurantId = String(req.params.id || '').trim();
  if (!restaurantId) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Restaurant id is required.');
  }
  const config = loadSwiggyConfig();
  const manager = new SwiggyMcpClientManager({ config, traceStore: defaultTraceStore });
  const dineout = new DineoutService(manager);
  try {
    const result = await dineout.getAvailableSlots(req.user.id, {
      restaurantId,
      date: typeof req.query.date === 'string' ? req.query.date : undefined,
      partySize: req.query.partySize ? Number(req.query.partySize) : undefined,
    });
    return ok(res, {
      restaurantId,
      slots: result.data,
      providerMode: result.providerMode,
      source: result.source,
      cached: false,
    });
  } catch (err) {
    if (err instanceof SwiggyMcpError) {
      return fail(res, err.status, err.code, err.message);
    }
    return fail(res, 502, 'SWIGGY_DINEOUT_ERROR', 'Unable to fetch available slots.');
  }
});

/**
 * GET /api/v1/integrations/swiggy/scenes/events/:id/shows
 * Fetches available shows for a Swiggy Scenes event.
 */
router.get('/swiggy/scenes/events/:id/shows', requireAuth, async (req, res) => {
  const eventId = String(req.params.id || '').trim();
  if (!eventId) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Event id is required.');
  }
  const config = loadSwiggyConfig();
  const manager = new SwiggyMcpClientManager({ config, traceStore: defaultTraceStore });
  const scenes = new ScenesService(manager);
  try {
    const result = await scenes.getEventShows(req.user.id, {
      eventId,
      venueId: typeof req.query.venueId === 'string' ? req.query.venueId : undefined,
    });
    return ok(res, {
      eventId,
      shows: result.data,
      providerMode: result.providerMode,
      source: result.source,
    });
  } catch (err) {
    if (err instanceof SwiggyMcpError) {
      return fail(res, err.status, err.code, err.message);
    }
    return fail(res, 502, 'SWIGGY_SCENES_ERROR', 'Unable to fetch event shows.');
  }
});

/**
 * POST /api/v1/integrations/swiggy/assistant/recommend
 * Deterministic 2gather Plan Assistant returning up to 3 ranked recommendations.
 * Never places bookings autonomously.
 */
router.post('/swiggy/assistant/recommend', requireAuth, async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const config = loadSwiggyConfig();
  const manager = new SwiggyMcpClientManager({ config, traceStore: defaultTraceStore });
  const dineoutService = new DineoutService(manager);
  const scenesService = new ScenesService(manager);

  try {
    const result = await getAssistantRecommendations(
      { dineoutService, scenesService },
      req.user.id,
      {
        location: typeof body.location === 'string' ? body.location : '',
        date: typeof body.date === 'string' ? body.date : '',
        time: typeof body.time === 'string' ? body.time : '',
        groupSize: Number(body.groupSize) || 1,
        budgetPerPerson: body.budgetPerPerson !== undefined ? Number(body.budgetPerPerson) : undefined,
        interests: Array.isArray(body.interests) ? body.interests : [],
        experienceTypes: Array.isArray(body.experienceTypes) ? body.experienceTypes : [],
      }
    );
    return ok(res, result);
  } catch (err) {
    if (err instanceof SwiggyMcpError) {
      return fail(res, err.status, err.code, err.message);
    }
    return fail(res, 502, 'ASSISTANT_ERROR', 'Unable to generate recommendations right now.');
  }
});

/**
 * GET /api/v1/integrations/swiggy/tools
 * Returns discovered remote MCP tools when connected, or local supported operations
 * when in mock/disconnected mode (marking official remote inventory unavailable).
 */
router.get('/swiggy/tools', requireAuth, async (req, res) => {
  const config = loadSwiggyConfig();
  const sessionKey = hashSessionKey(req.authToken);
  const oauthStatus = getConnectionStatus(sessionKey);
  const serverParam = typeof req.query.server === 'string' ? req.query.server.trim().toLowerCase() : 'dineout';
  const server = serverParam === 'scenes' ? 'scenes' : 'dineout';

  if (config.isMock || !oauthStatus.connected) {
    const localOps = [...(ALLOWED_TOOLS[server] || [])];
    return ok(res, {
      server,
      inventorySource: 'local-supported-operations',
      officialInventoryAvailable: false,
      tools: localOps,
      count: localOps.length,
      mode: config.mode,
    });
  }

  try {
    const manager = new SwiggyMcpClientManager({ config, traceStore: defaultTraceStore });
    const discovered = await manager.listTools(req.user.id, server);
    const names = discovered.map((t) => t.name).filter(Boolean);
    return ok(res, {
      server,
      inventorySource: 'mcp-tools-list',
      officialInventoryAvailable: true,
      tools: names,
      count: names.length,
      allowlistCount: (ALLOWED_TOOLS[server] || []).length,
      mode: config.mode,
    });
  } catch (err) {
    const localOps = [...(ALLOWED_TOOLS[server] || [])];
    return ok(res, {
      server,
      inventorySource: 'local-supported-operations',
      officialInventoryAvailable: false,
      tools: localOps,
      count: localOps.length,
      error: err instanceof Error ? err.message : 'Unable to discover remote MCP tools.',
      mode: config.mode,
    });
  }
});

module.exports = router;
