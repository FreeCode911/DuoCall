import { Activity, Gauge, Signal, SignalHigh, SignalLow, SignalMedium, type LucideIcon } from 'lucide-react'
import type { NetworkQuality } from '@duocall/shared'
import { useCallStore } from '@/store/useCallStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { cn } from '@/utils/cn'

const QUALITY_META: Record<
  NetworkQuality,
  { icon: LucideIcon; className: string; label: string }
> = {
  excellent: { icon: SignalHigh, className: 'text-success', label: 'Excellent' },
  good: { icon: SignalMedium, className: 'text-success', label: 'Good' },
  fair: { icon: SignalLow, className: 'text-warn', label: 'Fair' },
  poor: { icon: Signal, className: 'text-danger', label: 'Poor' },
}

export function NetworkIndicator() {
  const { ping, bitrate, quality } = useCallStore((s) => s.connectionStats)
  const showPing = useSettingsStore((s) => s.showPing)
  const showBitrate = useSettingsStore((s) => s.showBitrate)
  const showQuality = useSettingsStore((s) => s.showNetworkQuality)

  const meta = QUALITY_META[quality]
  const Icon = meta.icon
  const showAnything = showPing || showBitrate || showQuality

  if (!showAnything) return null

  return (
    <div
      className="flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-white backdrop-blur-md"
      title={`Network quality: ${meta.label}`}
    >
      {showQuality && (
        <Icon size={15} className={cn('shrink-0', meta.className)} aria-label={meta.label} />
      )}
      {showPing && (
        <span className="flex items-center gap-1 font-mono text-xs tabular-nums">
          <Activity size={12} className="text-muted" />
          {ping !== null ? `${ping} ms` : '—'}
        </span>
      )}
      {showBitrate && (
        <span className="flex items-center gap-1 font-mono text-xs tabular-nums">
          <Gauge size={12} className="text-muted" />
          {bitrate !== null ? `${bitrate} kbps` : '—'}
        </span>
      )}
    </div>
  )
}
