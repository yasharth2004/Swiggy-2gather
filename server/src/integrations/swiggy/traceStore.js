'use strict';

const crypto = require('node:crypto');

const MAX_TRACES = 30;

/**
 * In-memory ring buffer for sanitized MCP trace records.
 * Never stores access tokens, OAuth secrets, private account data, or payment details.
 */
class McpTraceStore {
  /**
   * @param {number} [maxEntries=200]
   */
  constructor(maxEntries = MAX_TRACES) {
    this.maxEntries = maxEntries;
    /** @type {Array<object>} */
    this.entries = [];
  }

  /**
   * Record a single sanitized trace entry.
   * @param {object} entry
   * @param {string} entry.userId
   * @param {'dineout'|'scenes'|'system'} entry.server
   * @param {string} entry.toolName
   * @param {'mcp-live'|'local-adapter'} entry.origin
   * @param {'ok'|'error'} entry.status
   * @param {number} entry.durationMs
   * @param {string} entry.providerMode
   * @param {string|null} [entry.errorCode]
   */
  record(entry) {
    const sanitized = {
      id: `tr_${crypto.randomBytes(4).toString('hex')}`,
      userId: String(entry.userId || 'anonymous'),
      server: entry.server || 'system',
      toolName: String(entry.toolName || 'unknown'),
      origin: entry.origin === 'mcp-live' ? 'mcp-live' : 'local-adapter',
      status: entry.status === 'error' ? 'error' : 'ok',
      durationMs: Math.max(0, Math.round(Number(entry.durationMs) || 0)),
      providerMode: String(entry.providerMode || 'mock'),
      summary: entry.summary ? String(entry.summary) : null,
      args: entry.args && typeof entry.args === 'object' ? entry.args : null,
      errorCode: entry.errorCode ? String(entry.errorCode) : null,
      timestamp: new Date().toISOString(),
    };

    this.entries.unshift(sanitized);
    if (this.entries.length > this.maxEntries) {
      this.entries.length = this.maxEntries;
    }
    return sanitized;
  }

  /**
   * Return sanitized traces without userId for client display.
   * @param {{ userId?: string, includeAll?: boolean, server?: string, limit?: number }} [options]
   */
  list(options = {}) {
    const limit = Math.max(1, Math.min(this.maxEntries, Number(options.limit) || 50));
    const serverFilter =
      options.server && options.server !== 'all' ? String(options.server).toLowerCase() : null;
    const filtered = this.entries.filter((e) => {
      if (!options.includeAll && e.userId !== options.userId) return false;
      if (serverFilter && e.server !== serverFilter) return false;
      return true;
    });
    return filtered.slice(0, limit).map(({ userId: _userId, ...publicEntry }) => publicEntry);
  }

  count(options = {}) {
    const serverFilter =
      options.server && options.server !== 'all' ? String(options.server).toLowerCase() : null;
    return this.entries.filter((e) => {
      if (!options.includeAll && e.userId !== options.userId) return false;
      if (serverFilter && e.server !== serverFilter) return false;
      return true;
    }).length;
  }

  clear() {
    this.entries = [];
  }
}

const defaultTraceStore = new McpTraceStore();

module.exports = {
  McpTraceStore,
  defaultTraceStore,
};
