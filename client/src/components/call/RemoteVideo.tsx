import { useEffect, useRef } from 'react'
import { Maximize, MicOff, VideoOff } from 'lucide-react'
import { useCallStore } from '@/store/useCallStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useIsDesktop } from '@/hooks/useMediaQuery'

export function RemoteVideo() {
  const remoteStream = useCallStore((s) => s.remoteStream)
  const remoteCameraOn = useCallStore((s) => s.remoteCameraOn)
  const remoteMicOn = useCallStore((s) => s.remoteMicOn)
  const audioOutputDeviceId = useSettingsStore((s) => s.audioOutputDeviceId)
  const isDesktop = useIsDesktop()
  const videoRef = useRef<HTMLVideoElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = videoRef.current
    if (el && remoteStream) {
      el.srcObject = remoteStream
      el.play().catch(() => undefined)
    }
  }, [remoteStream])

  useEffect(() => {
    const el = videoRef.current as (HTMLVideoElement & { setSinkId?: (id: string) => Promise<void> }) | null
    if (el?.setSinkId && audioOutputDeviceId) {
      el.setSinkId(audioOutputDeviceId).catch(() => undefined)
    }
  }, [audioOutputDeviceId, remoteStream])

  function toggleFullscreen() {
    const el = wrapRef.current
    if (!el) return
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    } else {
      void el.requestFullscreen().catch(() => undefined)
    }
  }

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 bg-black"
      onDoubleClick={toggleFullscreen}
    >
      <video ref={videoRef} autoPlay playsInline className="h-full w-full" />

      {remoteCameraOn === false && (
        <div className="absolute inset-0 grid place-items-center bg-black">
          <div className="flex flex-col items-center gap-3 text-muted">
            <div className="grid h-16 w-16 place-items-center rounded-full bg-elevated">
              <VideoOff size={26} />
            </div>
            <span className="text-sm">Camera is off</span>
          </div>
        </div>
      )}

      {remoteMicOn === false && (
        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white backdrop-blur-md">
          <MicOff size={12} />
          Muted
        </div>
      )}

      {isDesktop && (
        <button
          onClick={toggleFullscreen}
          aria-label="Toggle fullscreen (double-click too)"
          title="Toggle fullscreen"
          className="absolute bottom-4 right-4 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors hover:bg-black/60"
        >
          <Maximize size={16} />
        </button>
      )}
    </div>
  )
}
