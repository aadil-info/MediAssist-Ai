import 'dotenv/config'
import app from './src/app.js'
import { connectDB, disconnectDB } from './src/config/db.js'
import { env } from './src/config/env.js'
import { validateStartupEnv } from './src/config/validateEnv.js'
import {
  startReminderScheduler,
  stopReminderScheduler,
} from './src/services/reminderScheduler.js'

let server = null

/**
 * Gracefully stops the HTTP server and closes database connections on exit signals.
 */
const setupGracefulShutdown = () => {
  const shutdown = async (signal) => {
    console.log(`\n[SERVER] Received ${signal}. Shutting down gracefully...`)

    stopReminderScheduler()

    if (server) {
      await new Promise((resolve) => server.close(resolve))
      console.log('[SERVER] HTTP server closed')
    }

    await disconnectDB()
    process.exit(0)
  }

  process.on('SIGINT', () => {
    shutdown('SIGINT').catch((error) => {
      console.error(`[SERVER] Shutdown error: ${error.message}`)
      process.exit(1)
    })
  })

  process.on('SIGTERM', () => {
    shutdown('SIGTERM').catch((error) => {
      console.error(`[SERVER] Shutdown error: ${error.message}`)
      process.exit(1)
    })
  })

  process.on('unhandledRejection', (reason) => {
    console.error(
      `[SERVER] Unhandled promise rejection: ${reason?.message || 'unknown'}`
    )
  })
}

/**
 * Connects to MongoDB first, then starts the Express HTTP listener.
 */
const startServer = async () => {
  try {
    validateStartupEnv()
    await connectDB()
    startReminderScheduler()

    server = app.listen(env.PORT, () => {
      console.log(
        `[SERVER] MediAssist AI backend running in ${env.NODE_ENV} mode on port ${env.PORT}`
      )
    })

    setupGracefulShutdown()
  } catch (error) {
    console.error(`[SERVER] Failed to start server: ${error.message}`)
    process.exit(1)
  }
}

startServer()
