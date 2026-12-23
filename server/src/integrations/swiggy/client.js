'use strict';

const { loadSwiggyConfig, assertServerConfigured } = require('./config');
const { ERROR_CODES, SwiggyMcpError, normalizeProviderError } = require('./errors');
const { parseToolResult } = require('./resultParser');
const { ToolRegistry, isToolRetrySafe } = require('./toolRegistry');
const { getUserAccessToken } = require('./oauth');
const { defaultTraceStore } = require('./traceStore');

let sdkPromise = null;

/**
 * Dynamic import adapter so the CommonJS backend can load the ESM-only
 * @modelcontextprotocol/sdk without migrating the entire server to ESM.
 */
async function loadMcpSdk() {
  if (!sdkPromise) {
    sdkPromise = Promise.all([
      import('@modelcontextprotocol/sdk/client/index.js'),
      import('@modelcontextprotocol/sdk/client/streamableHttp.js'),
    ]).then(([clientMod, transportMod]) => ({
      Client: clientMod.Client,
      StreamableHTTPClientTransport: transportMod.StreamableHTTPClientTransport,
    }));
  }
  return sdkPromise;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout(promise, timeoutMs, context) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new SwiggyMcpError(
          ERROR_CODES.TIMEOUT,
          `Swiggy MCP request timed out after ${timeoutMs}ms`,
          { status: 504, retryable: true, ...context }
        )
      );
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

/**
 * Reusable MCP Client Manager for Swiggy Dineout & Scenes.
 * Keyed strictly by `${userId}::${serverName}` so authenticated client state
 * is never shared across users.
 */
class SwiggyMcpClientManager {
  /**
   * @param {object} [options]
   * @param {ReturnType<typeof loadSwiggyConfig>} [options.config]
   * @param {() => Promise<{Client: any, StreamableHTTPClientTransport: any}>} [options.sdkLoader]
   */
  constructor(options = {}) {
    this.config = options.config || loadSwiggyConfig();
    this.sdkLoader = options.sdkLoader || loadMcpSdk;
    this.traceStore = options.traceStore || defaultTraceStore;
    /** @type {Map<string, { client: any, transport: any, registry: ToolRegistry, connectedAt: number }>} */
    this.sessions = new Map();
  }

  _sessionKey(userId, serverName) {
    if (!userId || typeof userId !== 'string') {
      throw new SwiggyMcpError(
        ERROR_CODES.AUTH_REQUIRED,
        'A userId is required for per-user Swiggy MCP client context.',
        { status: 401, server: serverName }
      );
    }
    return `${userId}::${serverName}`;
  }

  /**
   * Connect (or reuse) a Streamable HTTP MCP client for the given user and server.
   * @param {string} userId
   * @param {'dineout'|'scenes'} serverName
   * @param {{ accessToken?: string }} [options]
   */
  async connect(userId, serverName, options = {}) {
    assertServerConfigured(this.config, serverName);
    const key = this._sessionKey(userId, serverName);
    const existing = this.sessions.get(key);
    if (existing) return existing;

    const accessToken =
      options.accessToken ||
      (this.config.mode === 'local-stub' ? null : getUserAccessToken(userId));

    if (!accessToken && this.config.mode !== 'local-stub') {
      throw new SwiggyMcpError(
        ERROR_CODES.AUTH_REQUIRED,
        `User "${userId}" has not connected their Swiggy account.`,
        { status: 401, server: serverName }
      );
    }

    const { Client, StreamableHTTPClientTransport } = await this.sdkLoader();
    const serverUrl = new URL(this.config.servers[serverName].url);
    const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};

    const transport = new StreamableHTTPClientTransport(serverUrl, {
      requestInit: { headers },
    });

    const client = new Client(
      { name: 'swiggy-2gather-backend', version: '1.0.0' },
      { capabilities: {} }
    );

    try {
      await withTimeout(client.connect(transport), this.config.requestTimeoutMs, {
        server: serverName,
      });
    } catch (err) {
      await transport.close?.().catch(() => {});
      throw normalizeProviderError(err, { server: serverName });
    }

    const entry = {
      client,
      transport,
      registry: new ToolRegistry(),
      connectedAt: Date.now(),
    };
    this.sessions.set(key, entry);
    return entry;
  }

  /**
   * Discover all tools via tools/list (handling cursor pagination) and populate ToolRegistry.
   * @param {string} userId
   * @param {'dineout'|'scenes'} serverName
   * @param {{ forceRefresh?: boolean }} [options]
   */
  async listTools(userId, serverName, options = {}) {
    const entry = await this.connect(userId, serverName, options);
    const allTools = [];
    let cursor;

    do {
      const response = await withTimeout(
        entry.client.listTools(cursor ? { cursor } : undefined),
        this.config.requestTimeoutMs,
        { server: serverName }
      );
      if (Array.isArray(response?.tools)) {
        allTools.push(...response.tools);
      }
      cursor = response?.nextCursor;
    } while (cursor);

    entry.registry.setTools(serverName, allTools);
    return allTools;
  }

  /**
   * Execute an explicitly allowed MCP tool with schema validation, timeout,
   * result parsing, and bounded retry honoring Retry-After for retry-safe tools.
   *
   * @param {string} userId
   * @param {'dineout'|'scenes'} serverName
   * @param {string} toolName
   * @param {Record<string, unknown>} [args={}]
   */
  async callTool(userId, serverName, toolName, args = {}) {
    const entry = await this.connect(userId, serverName);
    if (!entry.registry.getTool(serverName, toolName)) {
      await this.listTools(userId, serverName);
    }
    entry.registry.assertCallable(serverName, toolName, args);

    const canRetry = isToolRetrySafe(serverName, toolName);
    const maxAttempts = canRetry ? 1 + this.config.maxRetries : 1;
    let lastError;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const startedAt = Date.now();
      try {
        const raw = await withTimeout(
          entry.client.callTool({ name: toolName, arguments: args }),
          this.config.requestTimeoutMs,
          { server: serverName, toolName }
        );
        const parsed = parseToolResult(raw, { server: serverName, toolName });
        this.traceStore.record({
          userId,
          server: serverName,
          toolName,
          origin: 'mcp-live',
          status: 'ok',
          durationMs: Date.now() - startedAt,
          providerMode: this.config.mode,
        });
        return parsed;
      } catch (err) {
        const normalized = normalizeProviderError(err, { server: serverName, toolName });
        lastError = normalized;
        this.traceStore.record({
          userId,
          server: serverName,
          toolName,
          origin: 'mcp-live',
          status: 'error',
          durationMs: Date.now() - startedAt,
          providerMode: this.config.mode,
          errorCode: normalized.code,
        });

        if (!canRetry || !normalized.retryable || attempt >= maxAttempts) {
          throw normalized;
        }

        const backoffMs =
          normalized.retryAfterMs !== null
            ? Math.min(normalized.retryAfterMs, 10_000)
            : Math.min(250 * 2 ** (attempt - 1), 5_000);
        await sleep(backoffMs);
      }
    }

    throw lastError;
  }

  /**
   * Close a specific user's server connection.
   * @param {string} userId
   * @param {'dineout'|'scenes'} serverName
   */
  async close(userId, serverName) {
    const key = this._sessionKey(userId, serverName);
    const entry = this.sessions.get(key);
    if (!entry) return;
    this.sessions.delete(key);
    await entry.transport?.close?.().catch(() => {});
  }

  /**
   * Close all connections for a user (e.g. on logout/disconnect).
   * @param {string} userId
   */
  async closeUser(userId) {
    const prefix = `${userId}::`;
    const tasks = [];
    for (const [key, entry] of this.sessions.entries()) {
      if (key.startsWith(prefix)) {
        this.sessions.delete(key);
        tasks.push(entry.transport?.close?.().catch(() => {}));
      }
    }
    await Promise.all(tasks);
  }

  /**
   * Close all active MCP client connections (e.g. graceful shutdown).
   */
  async closeAll() {
    const tasks = [];
    for (const entry of this.sessions.values()) {
      tasks.push(entry.transport?.close?.().catch(() => {}));
    }
    this.sessions.clear();
    await Promise.all(tasks);
  }
}

module.exports = {
  loadMcpSdk,
  SwiggyMcpClientManager,
};
