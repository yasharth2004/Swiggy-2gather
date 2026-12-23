'use strict';

const crypto = require('node:crypto');
const { ERROR_CODES, SwiggyMcpError } = require('./errors');

const OAUTH_TX_TTL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Hash the Gather session bearer token so we never store raw app tokens
 * alongside Swiggy OAuth tokens, and so switching demo userIds cannot
 * hijack another session's linked Swiggy account.
 * @param {string} sessionToken
 */
function hashSessionKey(sessionToken) {
  return crypto.createHash('sha256').update(String(sessionToken || '')).digest('hex');
}

/**
 * In-memory token store implementing a minimal persistence interface.
 * Replace this class with an encrypted Redis/Postgres implementation
 * before staging or production deployment.
 */
class InMemoryTokenStore {
  constructor() {
    /** @type {Map<string, object>} */
    this.tokens = new Map();
  }
  get(key) {
    return this.tokens.get(key) || null;
  }
  set(key, value) {
    this.tokens.set(key, value);
  }
  delete(key) {
    this.tokens.delete(key);
  }
}

const defaultTokenStore = new InMemoryTokenStore();
/** @type {Map<string, { sessionKey: string, userId: string, codeVerifier: string, createdAt: number }>} */
const pendingStateStore = new Map();

function base64Url(buffer) {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function generatePkcePair() {
  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier).digest());
  return { codeVerifier, codeChallenge };
}

function purgeExpiredTransactions() {
  const now = Date.now();
  for (const [state, tx] of pendingStateStore.entries()) {
    if (now - tx.createdAt > OAUTH_TX_TTL_MS) {
      pendingStateStore.delete(state);
    }
  }
}

/**
 * Create an OAuth 2.1 + PKCE (S256) authorization request bound to the
 * initiating Gather application session.
 *
 * @param {object} config - Output of loadSwiggyConfig()
 * @param {string} userId
 * @param {string} sessionToken - Bearer token of the initiating app session
 */
function createAuthorizationRequest(config, userId, sessionToken) {
  purgeExpiredTransactions();

  if (!config.oauth.authorizeUrl || !config.oauth.clientId || !config.oauth.redirectUri) {
    throw new SwiggyMcpError(
      ERROR_CODES.CONFIG_ERROR,
      'Swiggy OAuth is not configured. Set SWIGGY_OAUTH_AUTHORIZE_URL, SWIGGY_OAUTH_CLIENT_ID, and SWIGGY_OAUTH_REDIRECT_URI.',
      { status: 500 }
    );
  }

  const state = base64Url(crypto.randomBytes(24));
  const { codeVerifier, codeChallenge } = generatePkcePair();
  const sessionKey = sessionToken ? hashSessionKey(sessionToken) : userId;

  pendingStateStore.set(state, {
    sessionKey,
    userId,
    codeVerifier,
    createdAt: Date.now(),
  });

  const url = new URL(config.oauth.authorizeUrl);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', config.oauth.clientId);
  url.searchParams.set('redirect_uri', config.oauth.redirectUri);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('state', state);
  url.searchParams.set('scope', config.oauth.scopes);

  return { authorizeUrl: url.toString(), state, expiresInSeconds: OAUTH_TX_TTL_MS / 1000 };
}

/**
 * Validate state, consume the single-use PKCE transaction, and exchange the
 * authorization code for tokens bound to the initiating session.
 *
 * @param {object} config
 * @param {string} code
 * @param {string} state
 */
async function exchangeAuthorizationCode(config, code, state) {
  purgeExpiredTransactions();
  const pending = pendingStateStore.get(state);
  pendingStateStore.delete(state); // Single-use consumption

  if (!pending || Date.now() - pending.createdAt > OAUTH_TX_TTL_MS) {
    throw new SwiggyMcpError(ERROR_CODES.AUTH_REQUIRED, 'Invalid or expired OAuth state.', {
      status: 400,
    });
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    code_verifier: pending.codeVerifier,
    redirect_uri: config.oauth.redirectUri,
    client_id: config.oauth.clientId,
  });

  const response = await fetch(config.oauth.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new SwiggyMcpError(
      ERROR_CODES.AUTH_REQUIRED,
      `Swiggy OAuth token exchange failed with status ${response.status}.`,
      { status: response.status }
    );
  }

  const tokenData = await response.json();
  setUserTokens(pending.sessionKey, tokenData);
  return { userId: pending.userId, connected: true };
}

/**
 * Attempt to refresh an expired Swiggy access token using the stored refresh token.
 * @param {object} config
 * @param {string} sessionOrUserKey
 */
async function refreshUserToken(config, sessionOrUserKey) {
  const existing = defaultTokenStore.get(sessionOrUserKey);
  if (!existing || !existing.refreshToken || !config.oauth.tokenUrl) {
    throw new SwiggyMcpError(
      ERROR_CODES.TOKEN_EXPIRED,
      'Swiggy OAuth token expired and cannot be refreshed. Please reconnect.',
      { status: 401 }
    );
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: existing.refreshToken,
    client_id: config.oauth.clientId,
  });

  const response = await fetch(config.oauth.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!response.ok) {
    defaultTokenStore.delete(sessionOrUserKey);
    throw new SwiggyMcpError(
      ERROR_CODES.TOKEN_EXPIRED,
      'Swiggy OAuth refresh failed. Please reconnect.',
      { status: 401 }
    );
  }

  const tokenData = await response.json();
  setUserTokens(sessionOrUserKey, tokenData);
  return tokenData.access_token;
}

function setUserTokens(sessionOrUserKey, tokenData) {
  const expiresInSec = Number(tokenData?.expires_in) || 3600;
  defaultTokenStore.set(sessionOrUserKey, {
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token || null,
    scope: tokenData.scope || 'mcp:tools',
    expiresAt: Date.now() + expiresInSec * 1000,
  });
}

function getUserAccessToken(sessionOrUserKey) {
  const record = defaultTokenStore.get(sessionOrUserKey);
  if (!record) return null;
  if (Date.now() >= record.expiresAt - 30_000) {
    throw new SwiggyMcpError(ERROR_CODES.TOKEN_EXPIRED, 'Swiggy OAuth token has expired.', {
      status: 401,
    });
  }
  return record.accessToken;
}

function getConnectionStatus(sessionOrUserKey) {
  const record = defaultTokenStore.get(sessionOrUserKey);
  if (!record) return { connected: false, expiresAt: null, scope: null };
  return {
    connected: Date.now() < record.expiresAt,
    expiresAt: new Date(record.expiresAt).toISOString(),
    scope: record.scope,
  };
}

function disconnectUser(sessionOrUserKey) {
  defaultTokenStore.delete(sessionOrUserKey);
}

module.exports = {
  hashSessionKey,
  InMemoryTokenStore,
  generatePkcePair,
  createAuthorizationRequest,
  exchangeAuthorizationCode,
  refreshUserToken,
  setUserTokens,
  getUserAccessToken,
  getConnectionStatus,
  disconnectUser,
};
