import React from 'react'
import { Skeleton } from '../../molecules/Skeleton'
import { Text } from '../../atoms'
import { useDateFormatter } from '../../../hooks/useDateFormatter'
import { browserLabel, deviceKind, deviceKindLabel, deviceTitle, known, prioritizeCurrentDevice, systemLabel, uniqueByDeviceId } from './helpers'
import { deviceKindIcons } from './PlatformIcons'
import styles from './styles.module.css'

/**
 * Device interface aligned with backend GraphQL schema
 */
interface Device {
  dId: string
  deviceId: string
  deviceName: string
  type?: string | null
  platform?: string | null
  version?: string | null
  shortName?: string | null
  locationFormat?: string | null
  family?: string | null
  os?: string | null
  model?: string | null
  ip?: string | null
  isBot?: boolean | null
  dState: number
  userId?: string | null
  createdAt: string
  updatedAt?: string | null
}

interface IDevicesProps {
  data: Device[]
  deviceId: string | null
  loading: boolean
}

interface DetailProps {
  icon: React.ReactNode
  label: string
  value: string
}

/**
 * One labelled detail of a device, with its icon.
 * @param {DetailProps} props - Icon, label and value.
 * @returns {JSX.Element} The detail row.
 */
const Detail: React.FC<DetailProps> = ({ icon, label, value }) => (
  <div className={styles.detail}>
    <span className={styles.detail__icon}>{icon}</span>
    <dt className={styles.detail__label}>{label}</dt>
    <dd className={styles.detail__value} title={value}>{value}</dd>
  </div>
)

/**
 * DeviceCard component to display a single device
 * @param {Device} device - Device object
 * @param {boolean} current - Whether it is the device in use
 * @returns {JSX.Element} Rendered device card
 */
const DeviceCard: React.FC<{ device: Device, current: boolean }> = ({ device, current }) => {
  const { formatDateTime } = useDateFormatter()
  const kind = deviceKind(device.type, device.os)
  const title = deviceTitle(device)
  const browser = browserLabel(device.family, device.version)
  const system = systemLabel(device.os, device.shortName)
  const model = known(device.model)
  const ip = known(device.ip)
  const location = known(device.locationFormat)
  const lastSeen = device.updatedAt ?? device.createdAt
  const date = (value: string): string => formatDateTime(value, { fallback: value })

  return (
    <li aria-current={current ? 'true' : undefined} className={`${styles.card} ${current ? styles['card--current'] : ''}`}>
      <header className={styles.card__header}>
        <span aria-hidden='true' className={styles.card__kind}>{deviceKindIcons[kind]}</span>
        <div className={styles.card__heading}>
          <Text as='h3' className={styles.card__title} title={title} weight='bold'>{title}</Text>
          <span className={styles.card__subtitle}>{model !== null ? `${deviceKindLabel(kind)} · ${model}` : deviceKindLabel(kind)}</span>
          {current && <span className={styles.badge}>Este dispositivo</span>}
        </div>
      </header>

      <dl className={styles.card__details}>
        {browser !== null && <Detail icon={deviceKindIcons.Browser} label='Navegador' value={browser} />}
        {system !== null && <Detail icon={deviceKindIcons.System} label='Sistema' value={system} />}
        {ip !== null && <Detail icon={deviceKindIcons.Network} label='IP' value={ip} />}
        {location !== null && <Detail icon={deviceKindIcons.Location} label='Ubicación' value={location} />}
        <Detail icon={deviceKindIcons.Clock} label='Último acceso' value={date(lastSeen)} />
        {typeof device.updatedAt === 'string' && device.updatedAt !== device.createdAt && (
          <Detail icon={deviceKindIcons.Calendar} label='Registrado' value={date(device.createdAt)} />
        )}
      </dl>

      {device.isBot === true && (
        <p className={styles.card__warning} role='note'>
          <span aria-hidden='true' className={styles.detail__icon}>{deviceKindIcons.Bot}</span>
          Acceso automatizado detectado
        </p>
      )}
    </li>
  )
}

/**
 * Devices component to display a list of devices.
 *
 * @param {Array} data - Array of device objects.
 * @param {string|null} deviceId - ID of the current device.
 * @param {boolean} loading - Loading state for the component.
 * @returns {JSX.Element} Rendered Devices component.
 */
export const Devices: React.FC<IDevicesProps> = ({
  data = [],
  deviceId = null,
  loading = false
}) => {
  if (loading) {
    return (
      <div aria-busy='true' className={styles.container}>
        <Skeleton height={150} margin='0' />
        <Skeleton height={150} margin='0' />
      </div>
    )
  }

  if (data.length === 0) {
    return <p className={styles.empty}>Aún no hay dispositivos registrados.</p>
  }

  const prioritizedData = prioritizeCurrentDevice(uniqueByDeviceId(data), deviceId ?? '')

  return (
    <ul aria-label='Dispositivos con acceso' className={styles.container}>
      {prioritizedData.map((device) => (
        <DeviceCard
          current={deviceId !== null && deviceId !== '' && device.deviceId === deviceId}
          device={device}
          key={device.dId}
        />
      ))}
    </ul>
  )
}
