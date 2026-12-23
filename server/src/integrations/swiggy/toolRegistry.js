'use strict';

const { ERROR_CODES, SwiggyMcpError } = require('./errors');

/**
 * Explicit allow-lists of tools exposed to Gather application services.
 * Arbitrary tool execution is intentionally disallowed.
 */
const ALLOWED_TOOLS = Object.freeze({
  dineout: Object.freeze([
    'search_restaurants_dineout',
    'get_restaurant_details',
    'get_available_slots',
    'book_table',
    'create_cart',
    'get_payment_options',
    'check_payment_status',
    'confirm_order',
    'get_booking_status',
  ]),
  scenes: Object.freeze([
    'discover_events',
    'search_events',
    'get_events_collection',
    'get_event_details',
    'get_event_venue_info',
    'get_saved_locations',
    'list_event_shows',
    'create_event_cart',
    'get_event_cart',
    'get_payment_options',
    'check_payment_status',
    'confirm_order',
    'place_event_order',
    'get_event_booking_status',
  ]),
});

/**
 * Read-only tools that are safe to retry automatically on transient errors.
 */
const RETRYABLE_TOOLS = Object.freeze({
  dineout: new Set([
    'search_restaurants_dineout',
    'get_restaurant_details',
    'get_available_slots',
    'get_payment_options',
    'check_payment_status',
    'get_booking_status',
  ]),
  scenes: new Set([
    'discover_events',
    'search_events',
    'get_events_collection',
    'get_event_details',
    'get_event_venue_info',
    'get_saved_locations',
    'list_event_shows',
    'get_event_cart',
    'get_payment_options',
    'check_payment_status',
    'get_event_booking_status',
  ]),
});

function isToolAllowed(serverName, toolName) {
  const list = ALLOWED_TOOLS[serverName];
  return Array.isArray(list) && list.includes(toolName);
}

function isToolRetrySafe(serverName, toolName) {
  const set = RETRYABLE_TOOLS[serverName];
  return set instanceof Set && set.has(toolName);
}

/**
 * Lightweight JSON Schema validator for MCP tool inputSchema.
 * Checks required properties, primitive types, and enum values.
 *
 * @param {object|null|undefined} schema
 * @param {Record<string, unknown>} args
 * @param {{ server?: string, toolName?: string }} [context]
 */
function validateToolArgs(schema, args, context = {}) {
  const input = args && typeof args === 'object' ? args : {};
  if (!schema || typeof schema !== 'object') return;

  const issues = [];
  const required = Array.isArray(schema.required) ? schema.required : [];
  for (const field of required) {
    if (input[field] === undefined || input[field] === null || input[field] === '') {
      issues.push(`Missing required argument "${field}"`);
    }
  }

  const properties = schema.properties && typeof schema.properties === 'object' ? schema.properties : {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    const propSchema = properties[key];
    if (!propSchema || typeof propSchema !== 'object') continue;

    if (Array.isArray(propSchema.enum) && !propSchema.enum.includes(value)) {
      issues.push(`Argument "${key}" must be one of: ${propSchema.enum.join(', ')}`);
    }

    if (propSchema.type) {
      const expectedTypes = Array.isArray(propSchema.type) ? propSchema.type : [propSchema.type];
      const actualType = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;
      const matches = expectedTypes.some((t) =>
        t === 'integer' ? typeof value === 'number' && Number.isInteger(value) : t === actualType
      );
      if (!matches) {
        issues.push(`Argument "${key}" expected type ${expectedTypes.join('|')}, received ${actualType}`);
      }
    }
  }

  if (issues.length > 0) {
    throw new SwiggyMcpError(
      ERROR_CODES.INVALID_TOOL_ARGS,
      `Invalid arguments for tool "${context.toolName || 'unknown'}": ${issues.join('; ')}`,
      {
        status: 400,
        server: context.server ?? null,
        toolName: context.toolName ?? null,
        details: { issues },
      }
    );
  }
}

class ToolRegistry {
  constructor() {
    /** @type {Map<string, Map<string, object>>} */
    this.byServer = new Map();
  }

  /**
   * Register discovered tool definitions for a server.
   * @param {string} serverName
   * @param {Array<object>} tools
   */
  setTools(serverName, tools) {
    const map = new Map();
    for (const tool of Array.isArray(tools) ? tools : []) {
      if (tool && typeof tool.name === 'string') {
        map.set(tool.name, tool);
      }
    }
    this.byServer.set(serverName, map);
  }

  /**
   * @param {string} serverName
   * @param {string} toolName
   * @returns {object|undefined}
   */
  getTool(serverName, toolName) {
    return this.byServer.get(serverName)?.get(toolName);
  }

  /**
   * Ensure a tool is explicitly allowed, discovered on the server, and args match inputSchema.
   * @param {string} serverName
   * @param {string} toolName
   * @param {Record<string, unknown>} args
   * @returns {object}
   */
  assertCallable(serverName, toolName, args) {
    if (!isToolAllowed(serverName, toolName)) {
      throw new SwiggyMcpError(
        ERROR_CODES.DISALLOWED_TOOL,
        `Tool "${toolName}" is not allowed on server "${serverName}".`,
        { status: 403, server: serverName, toolName }
      );
    }

    const tool = this.getTool(serverName, toolName);
    if (!tool) {
      throw new SwiggyMcpError(
        ERROR_CODES.MISSING_TOOL,
        `Tool "${toolName}" was not discovered on server "${serverName}".`,
        { status: 404, server: serverName, toolName }
      );
    }

    validateToolArgs(tool.inputSchema, args, { server: serverName, toolName });
    return tool;
  }
}

module.exports = {
  ALLOWED_TOOLS,
  RETRYABLE_TOOLS,
  isToolAllowed,
  isToolRetrySafe,
  validateToolArgs,
  ToolRegistry,
};
