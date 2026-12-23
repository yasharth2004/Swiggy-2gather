const crypto = require('node:crypto');
const express = require('express');
const {
  listDemoUsers,
  createSession,
  getSessionUser,
  deleteSession,
} = require('../data/store');

const router = express.Router();

function makeRequestId() {
  return `req_${crypto.randomBytes(6).toString('hex')}`;
}

function ok(res, data, status = 200) {
  return res.status(status).json({
    data,
    requestId: makeRequestId(),
    timestamp: new Date().toISOString(),
  });
}

function fail(res, status, code, message) {
  return res.status(status).json({
    error: {
      code,
      message,
      requestId: makeRequestId(),
    },
  });
}

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (token) {
    const user = getSessionUser(token);
    if (user) {
      req.authToken = token;
      req.user = user;
    }
  }
  return next();
}

function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  const user = getSessionUser(token);
  if (!user) {
    return fail(res, 401, 'UNAUTHORIZED', 'Authentication required. Please select a demo user.');
  }
  req.authToken = token;
  req.user = user;
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return fail(res, 403, 'FORBIDDEN', 'Admin role is required to access this resource.');
  }
  return next();
}

/**
 * Public endpoint returning the 5 seeded demo users for passwordless persona switching.
 * GET /api/v1/auth/demo-users
 */
router.get('/demo-users', (_req, res) => {
  return ok(res, listDemoUsers());
});

/**
 * Passwordless demo session creation.
 * POST /api/v1/auth/session
 * Body: { userId }
 */
router.post('/session', (req, res) => {
  const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
  if (!userId) {
    return fail(res, 400, 'VALIDATION_ERROR', 'userId is required to start a demo session.');
  }

  const session = createSession(userId);
  if (!session) {
    return fail(res, 404, 'USER_NOT_FOUND', `Unknown demo user: ${userId}`);
  }

  return ok(res, session, 200);
});

/**
 * Returns the currently authenticated user.
 * GET /api/v1/auth/me
 */
router.get('/me', requireAuth, (req, res) => {
  return ok(res, req.user);
});

/**
 * Signs out the current Bearer token session.
 * POST /api/v1/auth/logout
 */
router.post('/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) {
    deleteSession(token);
  }
  return ok(res, { ok: true });
});

module.exports = router;
module.exports.ok = ok;
module.exports.fail = fail;
module.exports.requireAuth = requireAuth;
module.exports.optionalAuth = optionalAuth;
module.exports.requireAdmin = requireAdmin;
module.exports.extractBearerToken = extractBearerToken;
