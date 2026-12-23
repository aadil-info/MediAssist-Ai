/**
 * GET /api/health
 * Basic liveness endpoint confirming the Express API is reachable.
 */
export const getHealthStatus = (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'MediAssist AI backend is running',
  })
}
