'use strict';

const { ERROR_CODES, SwiggyMcpError } = require('./errors');

const VALID_MODES = new Set(['mock', 'local-stub', 'staging', 'production']);

// Official documented production endpoints (no invented staging URLs).
const OFFICIAL_ENDPOINTS = Object.freeze({
  dineout: 'https://mcp.swiggy.com/dineout',
  scenes: 'https://mcp.swiggy.com/scenes',
  oauthAuthorize: 'https://mcp.swiggy.com/auth/authorize',
  oauthToken: 'https://mcp.swiggy.com/auth/token',
});

/**
 * Load and validate Swiggy MCP configuration from environment variables.
 * Never invents staging URLs or credentials.
 * @param {NodeJS.ProcessEnv} [env=process.env]
 */
function loadSwiggyConfig(env = process.env) {
  const rawMode = String(env.SWIGGY_MCP_MODE || 'mock').trim().toLowerCase();
  const mode = VALID_MODES.has(rawMode) ? rawMode : 'mock';
  const timeoutMs = Math.max(
    1000,
    Number.parseInt(String(env.SWIGGY_REQUEST_TIMEOUT_MS || '15000'), 10) || 15000
  );
  const maxRetries = Math.max(
    0,
    Math.min(5, Number.parseInt(String(env.SWIGGY_MAX_RETRIES || '2'), 10) || 2)
  );

  const isProd = mode === 'production';

  const dineoutUrl =
    String(env.SWIGGY_DINEOUT_URL || '').trim() || (isProd ? OFFICIAL_ENDPOINTS.dineout : '');
  const scenesUrl =
    String(env.SWIGGY_SCENES_URL || '').trim() || (isProd ? OFFICIAL_ENDPOINTS.scenes : '');
  const oauthAuthorizeUrl =
    String(env.SWIGGY_OAUTH_AUTHORIZE_URL || '').trim() ||
    (isProd ? OFFICIAL_ENDPOINTS.oauthAuthorize : '');
  const oauthTokenUrl =
    String(env.SWIGGY_OAUTH_TOKEN_URL || '').trim() ||
    (isProd ? OFFICIAL_ENDPOINTS.oauthToken : '');

  const config = {
    mode,
    isMock: mode === 'mock',
    requestTimeoutMs: timeoutMs,
    maxRetries,
    servers: {
      dineout: {
        name: 'dineout',
        url: dineoutUrl,
      },
      scenes: {
        name: 'scenes',
        url: scenesUrl,
      },
    },
    oauth: {
      clientId: String(env.SWIGGY_OAUTH_CLIENT_ID || '').trim(),
      redirectUri: String(env.SWIGGY_OAUTH_REDIRECT_URI || '').trim(),
      authorizeUrl: oauthAuthorizeUrl,
      tokenUrl: oauthTokenUrl,
      scopes: String(env.SWIGGY_OAUTH_SCOPES || 'mcp:tools').trim(),
    },
  };

  return config;
}

/**
 * Assert that a target MCP server URL is configured for the active mode.
 * @param {ReturnType<typeof loadSwiggyConfig>} config
 * @param {'dineout'|'scenes'} serverName
 */
function assertServerConfigured(config, serverName) {
  if (config.mode === 'mock') return;
  const serverCfg = config.servers[serverName];
  if (!serverCfg || !serverCfg.url) {
    throw new SwiggyMcpError(
      ERROR_CODES.CONFIG_ERROR,
      `Missing URL for Swiggy MCP server "${serverName}" in mode "${config.mode}". ` +
        `Set SWIGGY_${serverName.toUpperCase()}_URL explicitly (no staging endpoint is assumed).`,
      { status: 500, server: serverName }
    );
  }
}

module.exports = {
  VALID_MODES,
  OFFICIAL_ENDPOINTS,
  loadSwiggyConfig,
  assertServerConfigured,
};
