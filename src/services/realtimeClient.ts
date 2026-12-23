export type RealtimeTransport = 'websocket' | 'sse' | 'mock';

export type RealtimeEventType =
  | 'plan.updated'
  | 'rsvp.updated'
  | 'vote.updated'
  | 'chat.message'
  | 'booking.confirmed'
  | 'presence.changed'
  | 'analytics.updated';

export interface RealtimeEnvelope<TPayload = unknown> {
  channel: string;
  event: RealtimeEventType;
  payload: TPayload;
  timestamp: string;
}

export type RealtimeHandler<TPayload = unknown> = (
  message: RealtimeEnvelope<TPayload>
) => void;

export interface RealtimeClient {
  readonly transport: RealtimeTransport;
  subscribe<TPayload = unknown>(
    channel: string,
    handler: RealtimeHandler<TPayload>
  ): () => void;
  publish<TPayload = unknown>(
    channel: string,
    event: RealtimeEventType,
    payload: TPayload
  ): void;
  disconnect(): void;
}

const BROADCAST_NAME = 'gather.realtime.v1';

function normalizeChannel(channel: string): string {
  return channel.trim().toLowerCase();
}

/**
 * In-process + BroadcastChannel mock transport so multiple browser tabs
 * receive live plan/chat/RSVP updates during local hackathon demos.
 */
class MockRealtimeClient implements RealtimeClient {
  readonly transport: RealtimeTransport = 'mock';
  private listeners = new Map<string, Set<RealtimeHandler>>();
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(BROADCAST_NAME);
        this.channel.onmessage = (event: MessageEvent<RealtimeEnvelope>) => {
          this.dispatch(event.data);
        };
      } catch {
        this.channel = null;
      }
    }
  }

  subscribe<TPayload = unknown>(
    rawChannel: string,
    handler: RealtimeHandler<TPayload>
  ): () => void {
    const channel = normalizeChannel(rawChannel);
    const existing = this.listeners.get(channel) ?? new Set<RealtimeHandler>();
    const wrapped = handler as RealtimeHandler;
    existing.add(wrapped);
    this.listeners.set(channel, existing);

    return () => {
      existing.delete(wrapped);
      if (existing.size === 0) {
        this.listeners.delete(channel);
      }
    };
  }

  publish<TPayload = unknown>(
    rawChannel: string,
    event: RealtimeEventType,
    payload: TPayload
  ): void {
    const channel = normalizeChannel(rawChannel);
    const envelope: RealtimeEnvelope<TPayload> = {
      channel,
      event,
      payload,
      timestamp: new Date().toISOString(),
    };
    this.dispatch(envelope);
    try {
      this.channel?.postMessage(envelope);
    } catch {
      // Ignore cross-tab publish issues
    }
  }

  private dispatch(envelope: RealtimeEnvelope): void {
    const handlers = this.listeners.get(normalizeChannel(envelope.channel));
    if (!handlers) return;
    handlers.forEach((handler) => handler(envelope));
  }

  disconnect(): void {
    this.listeners.clear();
    this.channel?.close();
    this.channel = null;
  }
}

/**
 * WebSocket transport for live backend integration.
 * Queues subscribe() calls while CONNECTING, flushes onopen, and re-subscribes on reconnect.
 */
export function createWebSocketRealtimeClient(url: string): RealtimeClient {
  let socket: WebSocket | null = null;
  let manuallyClosed = false;
  let reconnectTimer: ReturnType<typeof globalThis.setTimeout> | null = null;
  let reconnectDelayMs = 1000;

  const listeners = new Map<string, Set<RealtimeHandler>>();
  const activeChannels = new Set<string>();
  const pendingSubscribes = new Set<string>();

  const sendFrame = (frame: Record<string, unknown>): boolean => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(frame));
      return true;
    }
    return false;
  };

  const flushSubscriptions = () => {
    const toSubscribe = new Set<string>([...activeChannels, ...pendingSubscribes]);
    pendingSubscribes.clear();
    for (const channel of toSubscribe) {
      if (activeChannels.has(channel)) {
        sendFrame({ action: 'subscribe', channel });
      }
    }
  };

  const scheduleReconnect = () => {
    if (manuallyClosed || reconnectTimer || activeChannels.size === 0) return;
    reconnectTimer = globalThis.setTimeout(() => {
      reconnectTimer = null;
      ensureSocket();
    }, reconnectDelayMs);
    reconnectDelayMs = Math.min(reconnectDelayMs * 1.5, 10_000);
  };

  const ensureSocket = () => {
    if (typeof WebSocket === 'undefined') return;
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    manuallyClosed = false;
    const ws = new WebSocket(url);
    socket = ws;

    ws.onopen = () => {
      reconnectDelayMs = 1000;
      flushSubscriptions();
    };

    ws.onmessage = (event) => {
      try {
        const envelope = JSON.parse(String(event.data)) as RealtimeEnvelope;
        const normalized = normalizeChannel(envelope.channel);
        listeners.get(normalized)?.forEach((handler) => handler(envelope));
      } catch {
        // Ignore malformed payloads
      }
    };

    ws.onclose = () => {
      if (socket === ws) {
        socket = null;
      }
      scheduleReconnect();
    };

    ws.onerror = () => {
      // onclose will trigger reconnect if needed
    };
  };

  return {
    transport: 'websocket',
    subscribe<TPayload = unknown>(rawChannel: string, handler: RealtimeHandler<TPayload>) {
      const channel = normalizeChannel(rawChannel);
      const set = listeners.get(channel) ?? new Set<RealtimeHandler>();
      const wrapped = handler as RealtimeHandler;
      set.add(wrapped);
      listeners.set(channel, set);

      const wasSubscribed = activeChannels.has(channel);
      activeChannels.add(channel);

      ensureSocket();

      if (!wasSubscribed) {
        if (!sendFrame({ action: 'subscribe', channel })) {
          pendingSubscribes.add(channel);
        }
      }

      return () => {
        set.delete(wrapped);
        if (set.size === 0) {
          listeners.delete(channel);
          activeChannels.delete(channel);
          pendingSubscribes.delete(channel);
          sendFrame({ action: 'unsubscribe', channel });
        }
      };
    },
    publish<TPayload = unknown>(
      rawChannel: string,
      event: RealtimeEventType,
      payload: TPayload
    ) {
      const channel = normalizeChannel(rawChannel);
      ensureSocket();
      sendFrame({
        channel,
        event,
        payload,
        timestamp: new Date().toISOString(),
      });
    },
    disconnect() {
      manuallyClosed = true;
      if (reconnectTimer) {
        globalThis.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      socket?.close();
      socket = null;
      listeners.clear();
      activeChannels.clear();
      pendingSubscribes.clear();
    },
  };
}

/**
 * Server-Sent Events (SSE) transport for one-way server push.
 */
export function createSseRealtimeClient(baseUrl: string): RealtimeClient {
  const sources = new Map<string, EventSource>();

  return {
    transport: 'sse',
    subscribe<TPayload = unknown>(rawChannel: string, handler: RealtimeHandler<TPayload>) {
      const channel = normalizeChannel(rawChannel);
      if (typeof EventSource === 'undefined') {
        return () => undefined;
      }
      const streamUrl = `${baseUrl.replace(/\/$/, '')}?channel=${encodeURIComponent(channel)}`;
      const source = new EventSource(streamUrl, { withCredentials: true });
      source.onmessage = (event) => {
        try {
          const envelope = JSON.parse(event.data) as RealtimeEnvelope<TPayload>;
          handler(envelope);
        } catch {
          // Ignore malformed events
        }
      };
      sources.set(channel, source);
      return () => {
        source.close();
        sources.delete(channel);
      };
    },
    publish() {
      // SSE is receive-only; mutations flow over REST via apiClient.
    },
    disconnect() {
      sources.forEach((source) => source.close());
      sources.clear();
    },
  };
}

function createConfiguredRealtimeClient(): RealtimeClient {
  const transport =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_REALTIME_TRANSPORT) ||
    'mock';
  const url =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_REALTIME_URL) ||
    'ws://localhost:8080/ws';

  if (transport === 'websocket') return createWebSocketRealtimeClient(url);
  if (transport === 'sse') return createSseRealtimeClient(url);
  return new MockRealtimeClient();
}

export const realtimeClient: RealtimeClient = createConfiguredRealtimeClient();
