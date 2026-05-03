const mongoose = require('mongoose');

// Server start time — captured once at module load
const SERVER_START_TIME = Date.now();

/**
 * Map mongoose connection readyState to a human-readable label.
 * 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
 */
const MONGO_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Check MongoDB connectivity with a lightweight ping command.
 * Returns { status, latencyMs } or { status, error }.
 */
async function checkMongo() {
  const state = mongoose.connection.readyState;

  // If not in "connected" state, skip the ping entirely
  if (state !== 1) {
    return {
      status: MONGO_STATE_MAP[state] || 'unknown',
      error: 'MongoDB connection is not in a ready state',
    };
  }

  try {
    const start = Date.now();
    await mongoose.connection.db.admin().command({ ping: 1 });
    const latencyMs = Date.now() - start;

    return { status: 'connected', latencyMs };
  } catch (err) {
    return { status: 'error', error: err.message };
  }
}

/**
 * Run the full health check and return a structured report.
 *
 * Shape:
 * {
 *   status: 'ok' | 'down',
 *   uptime: { seconds, human },
 *   timestamp: ISO-8601 string,
 *   dependencies: {
 *     mongodb: { status, latencyMs?, error? }
 *   }
 * }
 */
async function runHealthCheck() {
  const now = new Date();
  const uptimeSeconds = Math.floor((Date.now() - SERVER_START_TIME) / 1000);

  // --- dependency checks ---------------------------------------------------
  const mongoResult = await checkMongo();

  // Determine overall status — "ok" only if ALL dependencies pass
  const allHealthy = mongoResult.status === 'connected';

  return {
    status: allHealthy ? 'ok' : 'down',
    uptime: {
      seconds: uptimeSeconds,
      human: formatUptime(uptimeSeconds),
    },
    timestamp: now.toISOString(),
    dependencies: {
      mongodb: mongoResult,
    },
  };
}

/**
 * Convert seconds into a friendly "Xd Xh Xm Xs" string.
 */
function formatUptime(totalSeconds) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);

  return parts.join(' ');
}

module.exports = { runHealthCheck };
