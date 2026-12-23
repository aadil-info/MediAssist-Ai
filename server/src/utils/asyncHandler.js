/**
 * Wraps an async Express route handler and forwards rejected promises to next().
 * Keeps controller functions free of repetitive try/catch boilerplate.
 *
 * @param {import('express').RequestHandler} handler
 * @returns {import('express').RequestHandler}
 */
export const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next)
}
