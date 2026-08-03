import { existsSync } from 'node:fs'
import path from 'node:path'
import express from 'express'
import cors from 'cors'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import type { ClientToServerEvents, ServerToClientEvents } from '@duocall/shared'
import { config } from './config.js'
import { healthRoute } from './routes/health.js'
import { registerSocketHandlers } from './sockets/index.js'

const app = express()
app.use(cors({ origin: config.clientOrigin, credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use('/api', healthRoute)

const clientDist = process.env.CLIENT_DIST_DIR
  ? path.resolve(process.env.CLIENT_DIST_DIR)
  : path.resolve(process.cwd(), '..', 'client', 'dist')

if (existsSync(clientDist)) {
  app.use(express.static(clientDist))
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
      res.status(404).json({ error: 'Not found' })
      return
    }
    res.sendFile(path.join(clientDist, 'index.html'))
  })
}

const httpServer = createServer(app)
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: config.clientOrigin, credentials: true },
})
registerSocketHandlers(io)

httpServer.listen(config.port, () => {
  console.log(`[duocall] server listening on :${config.port}`)
})
