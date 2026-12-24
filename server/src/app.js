import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env, normalizeOrigin } from './config/env.js'
import { errorHandler } from './middleware/error.middleware.js'
import { notFoundHandler } from './middleware/notFound.middleware.js'
import { sanitizeRequest } from './middleware/sanitize.middleware.js'
import apiRouter from './routes/index.js'
import { ApiError } from './utils/ApiError.js'

const app = express()

// Trust first proxy hop in production so rate limiters see real client IPs
if (env.IS_PRODUCTION) {
  app.set('trust proxy', 1)
}

// Disable X-Powered-By header to avoid advertising framework details
app.disable('x-powered-by')

// Apply hardened HTTP security headers (HSTS, nosniff, frameguard, referrer-policy, CSP)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'no-referrer' },
  })
)

// Warn if CLIENT_URL is not configured or contains only invalid/wildcard entries
if (env.ALLOWED_ORIGINS.length === 0) {
  console.warn('[CORS] No valid origins configured in CLIENT_URL. Cross-origin browser requests will be blocked.')
}

// Strict CORS configuration driven by CLIENT_URL (never allows wildcard with credentials)
const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests with no Origin header (curl, server-to-server)
    if (!origin) {
      return callback(null, true)
    }

    const normalizedOrigin = normalizeOrigin(origin)
    if (normalizedOrigin && env.ALLOWED_ORIGINS.includes(normalizedOrigin)) {
      return callback(null, true)
    }

    console.warn(`[CORS] Blocked origin: ${origin}`)
    return callback(new ApiError(403, 'Origin not allowed by CORS policy'))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
  maxAge: 600,
}

const corsMiddleware = cors(corsOptions)
app.use(corsMiddleware)
// Explicit Express 5 preflight support for all API routes
app.options('/api/{*splat}', corsMiddleware)

// Parse incoming JSON / form payloads with tight body size limits
app.use(express.json({ limit: '200kb' }))
app.use(express.urlencoded({ extended: false, limit: '200kb' }))

// Guard against NoSQL operator injection and prototype pollution (Express 5 safe)
app.use(sanitizeRequest)

// Mount API routes
app.use('/api', apiRouter)

// Handle unmatched routes and centralized errors
app.use(notFoundHandler)
app.use(errorHandler)

export default app
