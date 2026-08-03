export interface DeviceGroups {
  cameras: MediaDeviceInfo[]
  mics: MediaDeviceInfo[]
  speakers: MediaDeviceInfo[]
}

export async function getDevices(): Promise<DeviceGroups> {
  const all = await navigator.mediaDevices.enumerateDevices()
  return {
    cameras: all.filter((d) => d.kind === 'videoinput'),
    mics: all.filter((d) => d.kind === 'audioinput'),
    speakers: all.filter((d) => d.kind === 'audiooutput'),
  }
}

export function deviceLabel(label: string, fallback: string): string {
  return label && label.trim().length > 0 ? label : fallback
}
