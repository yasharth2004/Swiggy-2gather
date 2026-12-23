'use strict';

const { ERROR_CODES, SwiggyMcpError, parseRetryAfterMs } = require('./errors');

/**
 * Attempt to parse a JSON string safely.
 * @param {string} text
 * @returns {{ ok: boolean, value: unknown }}
 */
function tryParseJson(text) {
  if (typeof text !== 'string') return { ok: false, value: null };
  const trimmed = text.trim();
  if (!trimmed || (!trimmed.startsWith('{') && !trimmed.startsWith('['))) {
    return { ok: false, value: null };
  }
  try {
    return { ok: true, value: JSON.parse(trimmed) };
  } catch {
    return { ok: false, value: null };
  }
}

/**
 * Extract human-readable text from MCP content blocks.
 * @param {Array<unknown>} content
 * @returns {string}
 */
function extractText(content) {
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
    .trim();
}

/**
 * Detect provider-level error envelopes returned inside otherwise successful MCP payloads.
 * @param {unknown} payload
 * @returns {{ isError: boolean, code?: string, message?: string, retryAfterMs?: number|null }}
 */
function detectProviderErrorEnvelope(payload) {
  if (!payload || typeof payload !== 'object') return { isError: false };
  if (payload.error && typeof payload.error === 'object') {
    return {
      isError: true,
      code: typeof payload.error.code === 'string' ? payload.error.code : undefined,
      message:
        typeof payload.error.message === 'string'
          ? payload.error.message
          : JSON.stringify(payload.error),
      retryAfterMs: parseRetryAfterMs(payload.error.retryAfter),
    };
  }
  if (payload.success === false && typeof payload.message === 'string') {
    return {
      isError: true,
      code: typeof payload.code === 'string' ? payload.code : undefined,
      message: payload.message,
      retryAfterMs: parseRetryAfterMs(payload.retryAfter),
    };
  }
  return { isError: false };
}

/**
 * Parse an MCP tools/call result into a normalized structure.
 * Handles structuredContent, JSON content blocks, isError, provider error envelopes,
 * and unexpected response shapes.
 *
 * @param {unknown} rawResult
 * @param {object} [context]
 * @param {string} [context.server]
 * @param {string} [context.toolName]
 * @returns {{ ok: true, data: unknown, rawText: string, format: string }}
 */
function parseToolResult(rawResult, context = {}) {
  const server = context.server ?? null;
  const toolName = context.toolName ?? null;

  if (!rawResult || typeof rawResult !== 'object') {
    return {
      ok: true,
      data: rawResult ?? null,
      rawText: rawResult == null ? '' : String(rawResult),
      format: 'primitive',
    };
  }

  const content = Array.isArray(rawResult.content) ? rawResult.content : [];
  const rawText = extractText(content);

  if (rawResult.isError === true) {
    const parsedErr = tryParseJson(rawText);
    const envelope = parsedErr.ok ? detectProviderErrorEnvelope(parsedErr.value) : { isError: false };
    const message =
      envelope.message || rawText || `Swiggy MCP tool "${toolName || 'unknown'}" returned an error.`;
    const code =
      envelope.code === 'RATE_LIMITED'
        ? ERROR_CODES.RATE_LIMITED
        : envelope.code === 'UNAUTHORIZED'
          ? ERROR_CODES.AUTH_REQUIRED
          : ERROR_CODES.PROVIDER_ERROR;
    throw new SwiggyMcpError(code, message, {
      status: code === ERROR_CODES.RATE_LIMITED ? 429 : code === ERROR_CODES.AUTH_REQUIRED ? 401 : 502,
      retryable: code === ERROR_CODES.RATE_LIMITED,
      retryAfterMs: envelope.retryAfterMs ?? null,
      server,
      toolName,
      details: parsedErr.ok ? parsedErr.value : rawResult,
    });
  }

  // 1. Prefer structuredContent when provided by the MCP server.
  if (rawResult.structuredContent !== undefined && rawResult.structuredContent !== null) {
    const envelope = detectProviderErrorEnvelope(rawResult.structuredContent);
    if (envelope.isError) {
      throw new SwiggyMcpError(ERROR_CODES.PROVIDER_ERROR, envelope.message || 'Provider error.', {
        status: 502,
        retryAfterMs: envelope.retryAfterMs ?? null,
        server,
        toolName,
        details: rawResult.structuredContent,
      });
    }
    return {
      ok: true,
      data: rawResult.structuredContent,
      rawText,
      format: 'structuredContent',
    };
  }

  // 2. Check JSON content blocks.
  for (const block of content) {
    if (!block || typeof block !== 'object') continue;
    if (block.type === 'json' && block.json !== undefined) {
      const envelope = detectProviderErrorEnvelope(block.json);
      if (envelope.isError) {
        throw new SwiggyMcpError(ERROR_CODES.PROVIDER_ERROR, envelope.message || 'Provider error.', {
          status: 502,
          retryAfterMs: envelope.retryAfterMs ?? null,
          server,
          toolName,
          details: block.json,
        });
      }
      return { ok: true, data: block.json, rawText, format: 'json-block' };
    }
    if (block.type === 'text' && typeof block.text === 'string') {
      const parsed = tryParseJson(block.text);
      if (parsed.ok) {
        const envelope = detectProviderErrorEnvelope(parsed.value);
        if (envelope.isError) {
          throw new SwiggyMcpError(ERROR_CODES.PROVIDER_ERROR, envelope.message || 'Provider error.', {
            status: 502,
            retryAfterMs: envelope.retryAfterMs ?? null,
            server,
            toolName,
            details: parsed.value,
          });
        }
        return { ok: true, data: parsed.value, rawText, format: 'text-json' };
      }
    }
  }

  // 3. Fallback for plain text or unexpected response shapes.
  if (rawText) {
    return { ok: true, data: rawText, rawText, format: 'text' };
  }

  return { ok: true, data: rawResult, rawText: '', format: 'raw' };
}

module.exports = {
  parseToolResult,
  tryParseJson,
  detectProviderErrorEnvelope,
};
