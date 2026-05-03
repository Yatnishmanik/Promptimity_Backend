const express = require('express');
const router = express.Router();
const { runHealthCheck } = require('../services/healthCheck');

/**
 * GET /api/health
 *
 * Lightweight health-check endpoint consumed by the browser extension
 * to detect backend availability.
 *
 * 200 — all systems operational
 * 500 — one or more critical dependencies are down
 */
router.get('/', async (_req, res) => {
  try {
    const report = await runHealthCheck();
    const httpStatus = report.status === 'ok' ? 200 : 500;

    return res.status(httpStatus).json(report);
  } catch (err) {
    // Absolute safety net — should never reach here, but if it does
    // the server stays alive and returns a clean JSON response.
    return res.status(500).json({
      status: 'down',
      error: 'Health check failed unexpectedly',
      message: err.message,
      timestamp: new Date().toISOString(),
    });
  }
});

module.exports = router;
