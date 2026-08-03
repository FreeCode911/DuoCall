interface DeviceSelectorProps {
  label: string
  value: string
  devices: MediaDeviceInfo[]
  onChange: (deviceId: string) => void
  emptyText?: string
}

export function DeviceSelector({ label, value, devices, onChange, emptyText }: DeviceSelectorProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink outline-none transition-shadow focus:ring-2 focus:ring-brand"
      >
        <option value="">Auto (default)</option>
        {devices.map((device) => (
          <option key={device.deviceId} value={device.deviceId}>
            {device.label || `Device ${device.deviceId.slice(0, 6)}`}
          </option>
        ))}
      </select>
      {devices.length === 0 && emptyText && (
        <span className="mt-1 block text-xs text-muted">{emptyText}</span>
      )}
    </label>
  )
}
