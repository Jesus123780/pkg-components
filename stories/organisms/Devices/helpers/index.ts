import { type DeviceKind } from '../PlatformIcons'

const UNKNOWN = new Set(['', 'unknown', 'null', 'undefined'])

/**
 * A device value worth showing: trimmed, never "Unknown"/empty.
 * @param {unknown} value - Raw value.
 * @returns {string | null} The text, or null.
 */
export const known = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const text = value.trim()
  return UNKNOWN.has(text.toLowerCase()) ? null : text
}

/**
 * Device kind from its stored type (Desktop/Mobile/Tablet), or from its OS when the type is absent.
 * @param {string | null | undefined} type - Stored device type.
 * @param {string | null | undefined} os - Stored operating system.
 * @returns {DeviceKind} The kind.
 */
export const deviceKind = (type?: string | null, os?: string | null): DeviceKind => {
  const t = (type ?? '').toLowerCase()
  if (t === 'mobile') return 'Mobile'
  if (t === 'tablet') return 'Tablet'
  if (t === 'desktop') return 'Desktop'
  return /^(ios|android)$/i.test(os ?? '') ? 'Mobile' : 'Desktop'
}

const KIND_LABEL: Record<DeviceKind, string> = { Desktop: 'Computador', Mobile: 'Celular', Tablet: 'Tableta' }

/**
 * Readable kind label.
 * @param {DeviceKind} kind - Device kind.
 * @returns {string} Spanish label.
 */
export const deviceKindLabel = (kind: DeviceKind): string => KIND_LABEL[kind]

/**
 * Title of a device card: its stored name, or "<browser> en <OS>" for older rows without one.
 * @param {{ deviceName?: string | null, family?: string | null, os?: string | null }} device - Device.
 * @returns {string} The title.
 */
export const deviceTitle = (device: { deviceName?: string | null, family?: string | null, os?: string | null }): string => {
  const name = known(device.deviceName)
  if (name !== null) return name
  const browser = known(device.family) ?? 'Navegador'
  const os = known(device.os)
  return os !== null ? `${browser} en ${os}` : browser
}

/**
 * "Chrome 131" from the browser family and its version (major only).
 * @param {string | null | undefined} family - Browser.
 * @param {string | null | undefined} version - Browser version.
 * @returns {string | null} The label, or null.
 */
export const browserLabel = (family?: string | null, version?: string | null): string | null => {
  const name = known(family)
  if (name === null) return null
  const major = known(version)?.split('.')[0]
  return major !== undefined && /^\d+$/.test(major) ? `${name} ${major}` : name
}

/**
 * "macOS", "Android 14" or "Windows 10/11": the OS and its version, when the version looks like one.
 * @param {string | null | undefined} os - Operating system.
 * @param {string | null | undefined} osVersion - OS version (stored in `shortName`).
 * @returns {string | null} The label, or null.
 */
export const systemLabel = (os?: string | null, osVersion?: string | null): string | null => {
  const name = known(os)
  if (name === null) return null
  const version = known(osVersion)
  return version !== null && /^[\d./]+$/.test(version) ? `${name} ${version}` : name
}

interface Device {
  deviceId: string
  [key: string]: any
}

/**
 * One entry per device and account: the same browser used by two people is listed twice (who signed
 * in is part of the entry). Repeated (deviceId, userId) rows keep the most recently seen one.
 * @param {Device[]} data - Devices.
 * @returns {Device[]} Devices without repeated `deviceId`, in original order of first appearance.
 */
export const uniqueByDeviceId = <T extends Device>(data: T[]): T[] => {
  if (!Array.isArray(data)) return data
  const lastSeen = (device: Device): number => Date.parse(device.updatedAt ?? device.createdAt ?? '') || 0
  const latest = new Map<string, T>()
  for (const device of data) {
    const key = `${device?.deviceId ?? device?.dId}\u0000${device?.userId ?? ''}`
    const previous = latest.get(key)
    if (previous === undefined || lastSeen(device) > lastSeen(previous)) latest.set(key, device)
  }
  const kept = new Set(latest.values())
  return data.filter(device => kept.has(device))
}

/**
 * Puts the current device first, keeping the order of the rest.
 * @param {Device[]} data - Devices.
 * @param {string} deviceId - Fingerprint of the current device.
 * @returns {Device[]} Devices with the current one first.
 */
export const prioritizeCurrentDevice = <T extends Device>(data: T[], deviceId: string): T[] => {
  if (!Array.isArray(data) || deviceId === '') return data
  const current = data.filter(device => device?.deviceId === deviceId)
  return (current.length > 0) ? [...current, ...data.filter(device => device?.deviceId !== deviceId)] : data
}
