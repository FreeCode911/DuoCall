import { useEffect, useRef } from 'react'
import { MonitorUp, VideoOff } from 'lucide-react'
import { useCallStore } from '@/store/useCallStore'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { cn } from '@/utils/cn'

export function LocalVideo() {
  const localStream = useCallStore((s) => s.localStream)
  const cameraOn = useCallStore((s) => s.cameraOn)
  const screenSharing = useCallStore((s) => s.screenSharing)
  const isDesktop = useIsDesktop()
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current && localStream) {
      videoRef.current.srcObject = localStream
    }
  }, [localStream])

  return (
    <div
      className={cn(
        'absolute z-20 overflow-hidden rounded-2xl border border-white/15 bg-black shadow-float',
        isDesktop ? 'bottom-4 left-4 h-36 w-56' : 'top-3 right-3 h-28 w-20 sm:h-32 sm:w-24',
      )}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={cn(
          'h-full w-full',
          cameraOn && (screenSharing ? '' : '-scale-x-100'),
          !cameraOn && 'hidden',
        )}
      />
      {!cameraOn && (
        <div className="grid h-full w-full place-items-center bg-elevated text-muted">
          {screenSharing ? <MonitorUp size={22} /> : <VideoOff size={22} />}
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-black/40 to-transparent" />
    </div>
  )
}
