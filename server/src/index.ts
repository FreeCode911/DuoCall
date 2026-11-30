import express from 'express'
import cors from 'cors'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import type { ClientToServerEvents, ServerToClientEvents } from '@duocall/shared'
import { config } from './config.js'
import { healthRoute } from './routes/health.js'
import { registerSocketHandlers } from './sockets/index.js'

const app = express()

const allowedOrigins = config.clientOrigin
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use('/api', healthRoute)

const httpServer = createServer(app)
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: allowedOrigins, credentials: true },
})
registerSocketHandlers(io)

httpServer.listen(config.port, () => {
  console.log(`[duocall] server listening on :${config.port}`)
})
