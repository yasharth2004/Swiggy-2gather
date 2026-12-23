'use strict';

/**
 * Normalized error codes for Swiggy MCP provider interactions.
 */
const ERROR_CODES = Object.freeze({
  AUTH_REQUIRED: 'SWIGGY_AUTH_REQUIRED',
  TOKEN_EXPIRED: 'SWIGGY_TOKEN_EXPIRED',
  RATE_LIMITED: 'SWIGGY_RATE_LIMITED',
  SERVICE_UNAVAILABLE: 'SWIGGY_SERVICE_UNAVAILABLE',
  INVALID_TOOL_ARGS: 'SWIGGY_INVALID_TOOL_ARGS',
  MISSING_TOOL: 'SWIGGY_MISSING_TOOL',
  DISALLOWED_TOOL: 'SWIGGY_DISALLOWED_TOOL',
  TIMEOUT: 'SWIGGY_TIMEOUT',
  PROVIDER_ERROR: 'SWIGGY_PROVIDER_ERROR',
  CONFIG_ERROR: 'SWIGGY_CONFIG_ERROR',
});

class SwiggyMcpError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {object} [options]
   * @param {number} [options.status=502]
   * @param {boolean} [options.retryable=false]
   * @param {number|null} [options.retryAfterMs=null]
   * @param {string|null} [options.server=null]
   * @param {string|null} [options.toolName=null]
   * @param {unknown} [options.details=null]
   * @param {Error} [options.cause]
   */
  constructor(code, message, options = {}) {
    super(message, options.cause ? { cause: options.cause } : undefined);
    this.name = 'SwiggyMcpError';
    this.code = code;
    this.status = options.status ?? 502;
    this.retryable = Boolean(options.retryable);
    this.retryAfterMs =
      typeof options.retryAfterMs === 'number' && Number.isFinite(options.retryAfterMs)
        ? Math.max(0, options.retryAfterMs)
        : null;
    this.server = options.server ?? null;
    this.toolName = options.toolName ?? null;
    this.details = options.details ?? null;
  }

  toJSON() {
    return {
      code: this.code,
      message: this.message,
      status: this.status,
      retryable: this.retryable,
      retryAfterMs: this.retryAfterMs,
      server: this.server,
      toolName: this.toolName,
      details: this.details,
    };
  }
}

/**
 * Parse an HTTP Retry-After header (seconds or HTTP date) into milliseconds.
 * @param {string|number|null|undefined} value
 * @returns {number|null}
 */
function parseRetryAfterMs(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.round(value * 1000));
  }
  const str = String(value).trim();
  const seconds = Number(str);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }
  const dateMs = Date.parse(str);
  if (Number.isFinite(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }
  return null;
}

/**
 * Normalize an arbitrary thrown error, HTTP response error, or SDK error into SwiggyMcpError.
 * @param {unknown} err
 * @param {object} [context]
 * @param {string} [context.server]
 * @param {string} [context.toolName]
 * @param {string|number|null} [context.retryAfterHeader]
 * @returns {SwiggyMcpError}
 */
function normalizeProviderError(err, context = {}) {
  if (err instanceof SwiggyMcpError) return err;

  const message =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : err && typeof err === 'object' && typeof err.message === 'string'
          ? err.message
          : 'Unknown Swiggy MCP error';
  const status =
    err && typeof err === 'object' && typeof err.status === 'number'
      ? err.status
      : err && typeof err === 'object' && typeof err.statusCode === 'number'
        ? err.statusCode
        : null;
  const retryAfterMs = parseRetryAfterMs(
    context.retryAfterHeader ??
      (err && typeof err === 'object' ? err.headers?.get?.('retry-after') || err.retryAfter : null)
  );
  const lower = message.toLowerCase();
  const base = {
    server: context.server ?? null,
    toolName: context.toolName ?? null,
    retryAfterMs,
    cause: err instanceof Error ? err : undefined,
  };

  if (
    (err && typeof err === 'object' && err.name === 'AbortError') ||
    lower.includes('timeout') ||
    lower.includes('timed out')
  ) {
    return new SwiggyMcpError(ERROR_CODES.TIMEOUT, `Swiggy MCP request timed out: ${message}`, {
      ...base,
      status: 504,
      retryable: true,
    });
  }

  if (status === 401 || lower.includes('expired token') || lower.includes('token expired')) {
    const isExpired = lower.includes('expired');
    return new SwiggyMcpError(
      isExpired ? ERROR_CODES.TOKEN_EXPIRED : ERROR_CODES.AUTH_REQUIRED,
      message || 'Swiggy authentication required.',
      { ...base, status: 401, retryable: false }
    );
  }

  if (status === 403) {
    return new SwiggyMcpError(ERROR_CODES.AUTH_REQUIRED, message || 'Swiggy access denied.', {
      ...base,
      status: 403,
      retryable: false,
    });
  }

  if (status === 429 || lower.includes('rate limit') || lower.includes('too many requests')) {
    return new SwiggyMcpError(
      ERROR_CODES.RATE_LIMITED,
      message || 'Swiggy MCP rate limit exceeded.',
      { ...base, status: 429, retryable: true }
    );
  }

  if (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('fetch failed') ||
    lower.includes('service unavailable')
  ) {
    return new SwiggyMcpError(
      ERROR_CODES.SERVICE_UNAVAILABLE,
      message || 'Swiggy MCP service is currently unavailable.',
      { ...base, status: 503, retryable: true }
    );
  }

  return new SwiggyMcpError(ERROR_CODES.PROVIDER_ERROR, message, {
    ...base,
    status: status && status >= 400 && status < 600 ? status : 502,
    retryable: false,
  });
}

module.exports = {
  ERROR_CODES,
  SwiggyMcpError,
  parseRetryAfterMs,
  normalizeProviderError,
};
