import { useEffect, useState } from 'react'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useCallStore } from '@/store/useCallStore'
import { cn } from '@/utils/cn'

function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

function CellularIcon() {
  return (
    <svg viewBox="0 0 18 12" width="18" height="12" fill="currentColor" aria-hidden>
      <rect x="0" y="7" width="3" height="5" rx="1" />
      <rect x="5" y="5" width="3" height="7" rx="1" />
      <rect x="10" y="3" width="3" height="9" rx="1" />
      <rect x="15" y="0" width="3" height="12" rx="1" />
    </svg>
  )
}

function WifiIcon() {
  return (
    <svg viewBox="0 0 18 13" width="18" height="13" fill="currentColor" aria-hidden>
      <path d="M9 2C5.6 2 2.5 3.3.2 5.6l1.5 1.5A8 8 0 0 1 9 3.7a8 8 0 0 1 7.3 3.4l1.5-1.5A10 10 0 0 0 9 2Z" />
      <path d="M9 5.2c-2 0-3.9.8-5.3 2.1l1.4 1.4A5.5 5.5 0 0 1 9 7a5.5 5.5 0 0 1 3.9 1.7l1.4-1.4A7.5 7.5 0 0 0 9 5.2Z" />
      <circle cx="9" cy="11.3" r="1.7" />
    </svg>
  )
}

function BatteryIcon() {
  return (
    <svg viewBox="0 0 27 13" width="27" height="13" aria-hidden>
      <rect
        x="0.5"
        y="0.5"
        width="22"
        height="12"
        rx="3.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.4"
      />
      <rect x="2" y="2" width="18" height="9" rx="2" fill="currentColor" />
      <rect x="24" y="4" width="3" height="5" rx="1.5" fill="currentColor" fillOpacity="0.4" />
    </svg>
  )
}

function StatusBar() {
  const now = useNow()
  const theme = useSettingsStore((s) => s.theme)
  const screen = useCallStore((s) => s.screen)
  const onCall = screen === 'call'
  const light = theme === 'light' && !onCall
  const hh = now.getHours().toString().padStart(2, '0')
  const mm = now.getMinutes().toString().padStart(2, '0')

  return (
    <div
      className={cn(
        'relative z-[60] flex h-12 shrink-0 items-end justify-between px-7 pb-[0.45rem]',
        onCall ? 'bg-black/70 text-white backdrop-blur-md' : 'bg-transparent',
        light ? 'text-black' : 'text-white',
      )}
    >
      <span className="text-[15px] font-semibold tabular-nums leading-none">{`${hh}:${mm}`}</span>
      <div className="flex items-center gap-[0.4rem]">
        <CellularIcon />
        <WifiIcon />
        <BatteryIcon />
      </div>
    </div>
  )
}

export function PhoneShell({ children }: { children: React.ReactNode }) {
  const isDesktop = useIsDesktop()

  if (isDesktop) {
    return (
      <div className="flex h-full w-full items-center justify-center overflow-hidden p-6">
        <div className="absolute inset-0 bg-[#07070b]" aria-hidden />
        <div
          className="absolute inset-0"
          aria-hidden
          style={{
            backgroundImage:
              'radial-gradient(60% 50% at 50% 0%, rgba(255,255,255,0.07), transparent 65%), radial-gradient(50% 40% at 85% 100%, rgba(255,255,255,0.04), transparent 60%)',
          }}
        />

        <div className="relative flex h-[min(100dvh-3rem,53.25rem)] w-[24.5rem] flex-col rounded-[3.5rem] bg-[#050507] p-[0.75rem] shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_90px_rgba(0,0,0,0.75)]">
          <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[2.75rem] bg-base contain-layout">
            <StatusBar />
            <div className="relative min-h-0 flex-1">{children}</div>
          </div>

          <div
            className="pointer-events-none absolute left-1/2 top-[0.875rem] z-[80] flex h-[1.85rem] w-[7rem] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-[0.5rem]"
            aria-hidden
          >
            <div className="h-[0.55rem] w-[0.55rem] rounded-full bg-[#111318]" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full w-full">
      <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-base contain-layout">
        <StatusBar />
        <div className="relative min-h-0 flex-1">{children}</div>
      </div>
    </div>
  )
}
