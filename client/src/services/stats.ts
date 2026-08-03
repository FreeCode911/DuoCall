import type { NetworkQuality } from '@duocall/shared'

export interface RawStats {
  bitrate: number | null
  rtt: number | null
  quality: NetworkQuality
}

let lastBytes = 0
let lastTime = Date.now()

export async function computeConnectionStats(pc: RTCPeerConnection): Promise<RawStats> {
  let report: RTCStatsReport
  try {
    report = await pc.getStats()
  } catch {
    return { bitrate: null, rtt: null, quality: 'poor' }
  }

  let totalBytes = 0
  let rtt: number | null = null
  let packetsLost = 0
  let packetsReceived = 0

  for (const s of report.values()) {
    const kind = s.kind
    if ((s.type === 'inbound-rtp' || s.type === 'outbound-rtp') && (kind === 'video' || kind === 'audio')) {
      totalBytes += (s as { bytesReceived?: number }).bytesReceived ?? 0
      totalBytes += (s as { bytesSent?: number }).bytesSent ?? 0
    }
    if (s.type === 'remote-inbound-rtp') {
      const r = s as unknown as { roundTripTime?: number; packetsLost?: number; packetsReceived?: number }
      if (r.roundTripTime !== undefined && rtt === null) rtt = r.roundTripTime * 1000
      packetsLost = r.packetsLost ?? 0
      packetsReceived = r.packetsReceived ?? 0
    }
  }

  const now = Date.now()
  const elapsedSec = (now - lastTime) / 1000
  let bitrate: number | null = null
  if (lastTime !== 0 && elapsedSec > 0.5 && totalBytes >= lastBytes) {
    bitrate = ((totalBytes - lastBytes) * 8) / 1000 / elapsedSec
  }
  lastBytes = totalBytes
  lastTime = now

  const total = packetsLost + packetsReceived
  const lossPct = total > 0 ? packetsLost / total : 0

  let quality: NetworkQuality
  const effectiveRtt = rtt
  if (effectiveRtt === null && lossPct === 0) quality = 'excellent'
  else if (effectiveRtt !== null && effectiveRtt < 100 && lossPct < 0.01) quality = 'excellent'
  else if (effectiveRtt !== null && effectiveRtt < 200 && lossPct < 0.03) quality = 'good'
  else if (effectiveRtt !== null && effectiveRtt < 400 && lossPct < 0.08) quality = 'fair'
  else quality = 'poor'

  return { bitrate: bitrate !== null ? Math.round(bitrate) : null, rtt, quality }
}
