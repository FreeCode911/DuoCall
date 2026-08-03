import { Router } from 'express'

export const healthRoute = Router()

healthRoute.get('/health', (_req, res) => {
  res.json({ ok: true, name: 'duocall-server', uptime: process.uptime() })
})
