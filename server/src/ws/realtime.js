const { WebSocketServer } = require('ws');

const clients = new Set();

function normalizeChannel(channel) {
  return String(channel || '').trim().toLowerCase();
}

/**
 * Attach WebSocket real-time hub to the existing HTTP server at /ws.
 * Protocol matches src/services/realtimeClient.ts:
 * - Client sends: { action: 'subscribe' | 'unsubscribe', channel: string }
 * - Server pushes: { channel, event, payload, timestamp }
 */
function attachRealtimeServer(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.channels = new Set();
    clients.add(ws);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (!msg || typeof msg !== 'object') return;

        if (msg.action === 'subscribe' && msg.channel) {
          ws.channels.add(normalizeChannel(msg.channel));
          return;
        }
        if (msg.action === 'unsubscribe' && msg.channel) {
          ws.channels.delete(normalizeChannel(msg.channel));
          return;
        }

        // Allow client-originated envelope relay for testing/compatibility
        if (msg.channel && msg.event) {
          broadcast(msg.channel, msg.event, msg.payload);
        }
      } catch {
        // Ignore malformed frames
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });

    ws.on('error', () => {
      clients.delete(ws);
    });
  });

  return wss;
}

function broadcast(rawChannel, event, payload) {
  const channel = normalizeChannel(rawChannel);
  if (!channel || !event) return 0;

  const envelope = JSON.stringify({
    channel,
    event,
    payload,
    timestamp: new Date().toISOString(),
  });

  let delivered = 0;
  for (const ws of clients) {
    if (ws.readyState === 1 && ws.channels && ws.channels.has(channel)) {
      try {
        ws.send(envelope);
        delivered += 1;
      } catch {
        // Ignore closed socket race
      }
    }
  }
  return delivered;
}

module.exports = {
  attachRealtimeServer,
  broadcast,
  normalizeChannel,
};
