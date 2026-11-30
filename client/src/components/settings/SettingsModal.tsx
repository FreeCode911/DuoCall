import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Monitor, Moon, Sun, X } from 'lucide-react'
import type { Resolution, Theme } from '@/store/useSettingsStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useCallStore } from '@/store/useCallStore'
import { getDevices, type DeviceGroups } from '@/services/devices'
import { DeviceSelector } from './DeviceSelector'
import { Toggle } from '@/components/common/Toggle'
import { cn } from '@/utils/cn'

export function SettingsModal() {
  const theme = useSettingsStore((s) => s.theme)
  const videoDeviceId = useSettingsStore((s) => s.videoDeviceId)
  const audioInputDeviceId = useSettingsStore((s) => s.audioInputDeviceId)
  const audioOutputDeviceId = useSettingsStore((s) => s.audioOutputDeviceId)
  const resolution = useSettingsStore((s) => s.resolution)
  const showPing = useSettingsStore((s) => s.showPing)
  const showBitrate = useSettingsStore((s) => s.showBitrate)
  const showNetworkQuality = useSettingsStore((s) => s.showNetworkQuality)
  const setTheme = useSettingsStore((s) => s.setTheme)
  const setVideoDevice = useSettingsStore((s) => s.setVideoDevice)
  const setAudioInputDevice = useSettingsStore((s) => s.setAudioInputDevice)
  const setAudioOutputDevice = useSettingsStore((s) => s.setAudioOutputDevice)
  const setResolution = useSettingsStore((s) => s.setResolution)
  const setShowPing = useSettingsStore((s) => s.setShowPing)
  const setShowBitrate = useSettingsStore((s) => s.setShowBitrate)
  const setShowNetworkQuality = useSettingsStore((s) => s.setShowNetworkQuality)

  const setSettingsOpen = useCallStore((s) => s.setSettingsOpen)
  const applyMediaSettings = useCallStore((s) => s.applyMediaSettings)

  const [devices, setDevices] = useState<DeviceGroups>({ cameras: [], mics: [], speakers: [] })

  useEffect(() => {
    void getDevices()
      .then(setDevices)
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setSettingsOpen])

  function changeVideo(id: string) {
    setVideoDevice(id)
    void applyMediaSettings()
  }

  function changeMic(id: string) {
    setAudioInputDevice(id)
    void applyMediaSettings()
  }

  function changeResolution(r: Resolution) {
    setResolution(r)
    void applyMediaSettings()
  }

  function themeOption(t: Theme, label: string, icon: React.ReactNode) {
    return (
      <button
        type="button"
        onClick={() => setTheme(t)}
        aria-pressed={theme === t}
        className={cn(
          'flex flex-1 flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-medium transition-all',
          theme === t
            ? 'border-brand bg-brand/10 text-ink'
            : 'border-line text-muted hover:border-brand/50',
        )}
      >
        {icon}
        {label}
      </button>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setSettingsOpen(false)}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 md:items-center md:p-6"
    >
      <motion.div
        initial={{ y: 48, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 48, opacity: 0, scale: 0.98 }}
        transition={{ type: 'tween', duration: 0.22 }}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-surface shadow-float md:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-semibold text-ink">Settings</h2>
          <button
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings"
            className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-4">
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
              Appearance
            </h3>
            <div className="flex gap-3">
              {themeOption('dark', 'Dark', <Moon size={18} />)}
              {themeOption('light', 'Light', <Sun size={18} />)}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Video</h3>
            <DeviceSelector
              label="Camera"
              value={videoDeviceId}
              devices={devices.cameras}
              onChange={changeVideo}
              emptyText="No cameras detected"
            />
            <div className="flex items-center gap-2">
              <Monitor size={16} className="text-muted" />
              <span className="text-xs font-medium text-muted">Resolution</span>
              <span className="flex-1" />
              {(['720p', '1080p'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => changeResolution(r)}
                  aria-pressed={resolution === r}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                    resolution === r
                      ? 'bg-brand text-white'
                      : 'bg-elevated text-muted hover:text-ink',
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Audio</h3>
            <DeviceSelector
              label="Microphone"
              value={audioInputDeviceId}
              devices={devices.mics}
              onChange={changeMic}
              emptyText="No microphones detected"
            />
            <DeviceSelector
              label="Speaker"
              value={audioOutputDeviceId}
              devices={devices.speakers}
              onChange={setAudioOutputDevice}
              emptyText="No speakers detected"
            />
          </section>

          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Connection
            </h3>
            <Toggle
              checked={showNetworkQuality}
              onChange={setShowNetworkQuality}
              label="Network quality"
              description="Shows an overall quality indicator"
            />
            <Toggle
              checked={showPing}
              onChange={setShowPing}
              label="Ping"
              description="Round-trip latency to the signaling server"
            />
            <Toggle
              checked={showBitrate}
              onChange={setShowBitrate}
              label="Bitrate"
              description="Incoming media bitrate in kbps"
            />
          </section>
        </div>
      </motion.div>
    </motion.div>
  )
}
