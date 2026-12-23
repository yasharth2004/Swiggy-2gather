const http = require('node:http');
const cors = require('cors');
const express = require('express');
const authRouter = require('./routes/auth');
const { ok, fail } = require('./routes/auth');
const usersRouter = require('./routes/users');
const discoveryRouter = require('./routes/discovery');
const plansRouter = require('./routes/plans');
const paymentsRouter = require('./routes/payments');
const bookingsRouter = require('./routes/bookings');
const analyticsRouter = require('./routes/analytics');
const integrationsRouter = require('./routes/integrations');
const { resetDemoStore } = require('./data/store');
const { attachRealtimeServer, broadcast } = require('./ws/realtime');

const PORT = Number(process.env.PORT) || 8080;

const app = express();

app.use(cors());
app.use(express.json());

// Health probe
app.get('/api/v1/health', (_req, res) => {
  return ok(res, { status: 'ok', service: 'gather-api' });
});

// Mount all REST route modules
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/discovery', discoveryRouter);
app.use('/api/v1/plans', plansRouter);
app.use('/api/v1/payments', paymentsRouter);
app.use('/api/v1/bookings', bookingsRouter);
app.use('/api/v1/admin', analyticsRouter);
app.use('/api/v1/integrations', integrationsRouter);

// Reset demo state to clean seeded fixtures
app.post('/api/v1/demo/reset', (_req, res) => {
  const summary = resetDemoStore();
  broadcast('analytics:admin', 'analytics.updated', { reason: 'demo.reset' });
  return ok(res, { reset: true, ...summary });
});

// Consistent JSON error envelope for unknown API routes
app.use('/api/v1', (req, res) => {
  return fail(res, 404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`);
});

const server = http.createServer(app);
const wss = attachRealtimeServer(server);

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Gather API server listening on http://localhost:${PORT}/api/v1`);
    console.log(`Gather WebSocket hub listening on ws://localhost:${PORT}/ws`);
  });
}

module.exports = { app, server, wss };
