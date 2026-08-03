import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'dark' | 'light'
export type Resolution = '720p' | '1080p'

interface SettingsState {
  theme: Theme
  videoDeviceId: string
  audioInputDeviceId: string
  audioOutputDeviceId: string
  resolution: Resolution
  showPing: boolean
  showBitrate: boolean
  showNetworkQuality: boolean
  setTheme: (theme: Theme) => void
  setVideoDevice: (id: string) => void
  setAudioInputDevice: (id: string) => void
  setAudioOutputDevice: (id: string) => void
  setResolution: (resolution: Resolution) => void
  setShowPing: (v: boolean) => void
  setShowBitrate: (v: boolean) => void
  setShowNetworkQuality: (v: boolean) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      videoDeviceId: '',
      audioInputDeviceId: '',
      audioOutputDeviceId: '',
      resolution: '720p',
      showPing: true,
      showBitrate: false,
      showNetworkQuality: true,
      setTheme: (theme) => set({ theme }),
      setVideoDevice: (videoDeviceId) => set({ videoDeviceId }),
      setAudioInputDevice: (audioInputDeviceId) => set({ audioInputDeviceId }),
      setAudioOutputDevice: (audioOutputDeviceId) => set({ audioOutputDeviceId }),
      setResolution: (resolution) => set({ resolution }),
      setShowPing: (showPing) => set({ showPing }),
      setShowBitrate: (showBitrate) => set({ showBitrate }),
      setShowNetworkQuality: (showNetworkQuality) => set({ showNetworkQuality }),
    }),
    {
      name: 'duocall-settings',
      partialize: (s) => ({
        theme: s.theme,
        videoDeviceId: s.videoDeviceId,
        audioInputDeviceId: s.audioInputDeviceId,
        audioOutputDeviceId: s.audioOutputDeviceId,
        resolution: s.resolution,
        showPing: s.showPing,
        showBitrate: s.showBitrate,
        showNetworkQuality: s.showNetworkQuality,
      }),
    },
  ),
)
