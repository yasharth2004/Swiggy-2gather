import { apiClient, shouldUseMockServices } from './apiClient';

export type McpConnectionState =
  | 'live'
  | 'fallback'
  | 'connecting'
  | 'reconnect_required';

export interface SwiggyStatusPayload {
  mode: 'mock' | 'local-stub' | 'staging' | 'production' | string;
  connectionState: McpConnectionState;
  label:
    | 'Live Swiggy MCP'
    | 'Schema-Matched Fallback'
    | 'Connecting'
    | 'Reconnect Required';
  connected: boolean;
  expiresAt: string | null;
  scope?: string | null;
  traceCount?: number;
  servers: {
    dineout: { configured: boolean };
    scenes: { configured: boolean };
  };
}

export interface McpTraceEntry {
  id: string;
  server: 'dineout' | 'scenes' | 'system';
  toolName: string;
  origin: 'mcp-live' | 'local-adapter';
  status: 'ok' | 'error';
  durationMs: number;
  providerMode: string;
  summary?: string | null;
  args?: Record<string, unknown> | null;
  errorCode: string | null;
  timestamp: string;
}

export interface AvailabilityResponse<T = unknown> {
  slots?: T[];
  shows?: T[];
  providerMode: string;
  source: string;
  cached?: boolean;
}

/**
 * Frontend adapter for Swiggy MCP backend routes.
 * All OAuth tokens remain strictly server-side; React only calls /api/v1/integrations/swiggy/*.
 */
export const swiggyIntegrationService = {
  async getStatus(): Promise<SwiggyStatusPayload> {
    if (shouldUseMockServices()) {
      return {
        mode: 'mock',
        connectionState: 'fallback',
        label: 'Schema-Matched Fallback',
        connected: false,
        expiresAt: null,
        servers: {
          dineout: { configured: true },
          scenes: { configured: true },
        },
      };
    }
    return apiClient.get<SwiggyStatusPayload>('/integrations/swiggy/status');
  },

  async connect(): Promise<{ authorizeUrl: string; expiresInSeconds: number }> {
    return apiClient.get<{ authorizeUrl: string; expiresInSeconds: number }>(
      '/integrations/swiggy/connect'
    );
  },

  async disconnect(): Promise<{ connected: boolean; disconnected: boolean }> {
    return apiClient.post<{ connected: boolean; disconnected: boolean }>(
      '/integrations/swiggy/disconnect',
      {}
    );
  },

  async getTools(server: 'dineout' | 'scenes'): Promise<{
    server: 'dineout' | 'scenes';
    inventorySource: 'local-supported-operations' | 'mcp-tools-list';
    officialInventoryAvailable: boolean;
    tools: string[];
    count: number;
    mode: string;
  }> {
    if (shouldUseMockServices()) {
      return {
        server,
        inventorySource: 'local-supported-operations',
        officialInventoryAvailable: false,
        tools: [],
        count: 0,
        mode: 'mock',
      };
    }
    return apiClient.get('/integrations/swiggy/tools', { query: { server } });
  },

  async getTraces(
    limit = 30,
    server: 'all' | 'dineout' | 'scenes' = 'all'
  ): Promise<{ items: McpTraceEntry[]; total: number; mode: string }> {
    if (shouldUseMockServices()) {
      return { items: [], total: 0, mode: 'mock' };
    }
    return apiClient.get<{ items: McpTraceEntry[]; total: number; mode: string }>(
      '/integrations/swiggy/traces',
      { query: { limit, server } }
    );
  },

  async getDineoutSlots(
    restaurantId: string,
    params?: { date?: string; partySize?: number }
  ): Promise<AvailabilityResponse<string>> {
    if (shouldUseMockServices()) {
      return {
        slots: ['7:30 PM', '8:30 PM', '9:30 PM'],
        providerMode: 'mock',
        source: 'local-fixtures',
        cached: false,
      };
    }
    return apiClient.get<AvailabilityResponse<string>>(
      `/integrations/swiggy/dineout/restaurants/${encodeURIComponent(restaurantId)}/slots`,
      { query: params }
    );
  },

  async getScenesShows(
    eventId: string,
    params?: { venueId?: string }
  ): Promise<AvailabilityResponse<string>> {
    if (shouldUseMockServices()) {
      return {
        shows: ['7:30 PM', '8:30 PM', '9:30 PM'],
        providerMode: 'mock',
        source: 'local-fixtures',
      };
    }
    return apiClient.get<AvailabilityResponse<string>>(
      `/integrations/swiggy/scenes/events/${encodeURIComponent(eventId)}/shows`,
      { query: params }
    );
  },
};
