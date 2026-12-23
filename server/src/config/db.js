import mongoose from 'mongoose'
import { env } from './env.js'

let listenersRegistered = false

/**
 * Registers Mongoose connection lifecycle listeners once per process.
 */
const registerConnectionListeners = () => {
  if (listenersRegistered) return

  mongoose.connection.on('error', (error) => {
    console.error(`[DB] MongoDB connection error: ${error.message}`)
  })

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected')
  })

  listenersRegistered = true
}

/**
 * Establishes a MongoDB connection using Mongoose and MONGODB_URI from env.
 * Fails fast without hardcoding fallback credentials.
 */
export const connectDB = async () => {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in environment variables')
  }

  registerConnectionListeners()

  const connection = await mongoose.connect(env.MONGODB_URI)
  console.log(`[DB] MongoDB connected: ${connection.connection.host}`)

  return connection
}

/**
 * Gracefully closes the active Mongoose connection.
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
    console.log('[DB] MongoDB connection closed')
  }
}
