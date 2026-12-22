import React from 'react'
import { Skeleton } from '../../molecules/Skeleton'
import { ContextualEmptyState } from '../../molecules/ContextualEmptyState'
import { CollapsibleSection } from '../../molecules/CollapsibleSection'
import { useDateFormatter } from '../../../hooks/useDateFormatter'
import { browserLabel, deviceKind, deviceKindLabel, deviceTitle, known, prioritizeCurrentDevice, systemLabel, uniqueByDeviceId } from './helpers'
import { deviceKindIcons } from './PlatformIcons'
import styles from './styles.module.css'

/** Device-type pictograms (desktop, phone, tablet, browser…) for other device screens. */
export { deviceKindIcons }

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
  /** Account that signed in on the device (shown when the list covers several people). */
  userName?: string | null
  userEmail?: string | null
  /** Signed in with the account viewing the list: with several people per browser, only it is "Este dispositivo". */
  mine?: boolean | null
  createdAt: string
  updatedAt?: string | null
}

interface IDevicesProps {
  data: Device[]
  deviceId: string | null
  loading: boolean
  /** The list could not be read: shown as an error, never as "no devices". */
  error?: boolean
}

interface DetailProps {
  label: string
  value: string
}

/**
 * One labelled detail of a device.
 * @param {DetailProps} props - Label and value.
 * @returns {JSX.Element} The detail row.
 */
const Detail: React.FC<DetailProps> = ({ label, value }) => (
  <div className={styles.detail}>
    <dt className={styles.detail__label}>{label}</dt>
    <dd className={styles.detail__value}>{value}</dd>
  </div>
)

const capitalize = (text: string): string => text.charAt(0).toLocaleUpperCase() + text.slice(1)

/**
 * One device as a row of the list: name, "this device" mark, last access and account at a glance;
 * browser version, system, IP and dates are disclosed on demand.
 * @param {Device} device - Device object
 * @param {boolean} current - Whether it is the device in use
 * @returns {JSX.Element} Rendered device row
 */
const DeviceCard: React.FC<{ device: Device, current: boolean }> = ({ device, current }) => {
  const { formatDateTime, formatRelative } = useDateFormatter()
  const kind = deviceKind(device.type, device.os)
  const title = deviceTitle(device)
  const browser = browserLabel(device.family, device.version)
  const system = systemLabel(device.os, device.shortName)
  const model = known(device.model)
  const ip = known(device.ip)?.replace(/^::ffff:/i, '') ?? null
  const user = known(device.userName) ?? known(device.userEmail)
  const location = known(device.locationFormat)
  const lastSeen = device.updatedAt ?? device.createdAt
  const date = (value: string): string => formatDateTime(value, { fallback: value })
  const lastSeenRelative = capitalize(formatRelative(lastSeen, { fallback: date(lastSeen) }))
  // The title already reads "<browser> en <system>": a detail is listed only when it adds something (a version).
  const repeatsTitle = (value: string): boolean => title.toLowerCase().includes(value.toLowerCase())
  const isBot = device.isBot === true

  return (
    <li aria-current={current ? 'true' : undefined} className={`${styles.card} ${current ? styles['card--current'] : ''}`}>
      <CollapsibleSection
        appearance='plain'
        icon={<span className={styles.kind}>{deviceKindIcons[kind]}</span>}
        subtitle={
          <span className={styles.meta}>
            {current && <span className={styles.badge}>Este dispositivo</span>}
            {isBot && <span className={styles.meta__warning}>Acceso automatizado</span>}
            <span className={styles.meta__time}>
              <span className={styles.srOnly}>Último acceso: </span>
              {lastSeenRelative}
            </span>
            {/* The viewer's own session on this device: the account stays in the details. */}
            {user !== null && !(current && device.mine === true) && <span className={styles.meta__user} title={user}>{user}</span>}
          </span>
        }
        title={title}
      >
        <dl className={styles.card__details}>
          {user !== null && <Detail label='Usuario' value={user} />}
          <Detail label='Último acceso' value={date(lastSeen)} />
          {typeof device.updatedAt === 'string' && device.updatedAt !== device.createdAt && (
            <Detail label='Registrado' value={date(device.createdAt)} />
          )}
          <Detail label='Tipo'
            value={model !== null ? `${deviceKindLabel(kind)} · ${model}` : deviceKindLabel(kind)}
          />
          {browser !== null && !repeatsTitle(browser) && <Detail label='Navegador' value={browser} />}
          {system !== null && !repeatsTitle(system) && <Detail label='Sistema' value={system} />}
          {ip !== null && <Detail label='IP' value={ip} />}
          {location !== null && <Detail label='Ubicación' value={location} />}
        </dl>

        {isBot && (
          <p className={styles.card__warning} role='note'>
            <span aria-hidden='true' className={styles.detail__icon}>{deviceKindIcons.Bot}</span>
            Acceso automatizado detectado
          </p>
        )}
      </CollapsibleSection>
    </li>
  )
}

/**
 * Devices component to display a list of devices.
 *
 * @param {Array} data - Array of device objects.
 * @param {string|null} deviceId - ID of the current device.
 * @param {boolean} loading - Loading state for the component.
 * @param {boolean} error - Whether the list could not be read.
 * @returns {JSX.Element} Rendered Devices component.
 */
export const Devices: React.FC<IDevicesProps> = ({
  data = [],
  deviceId = null,
  loading = false,
  error = false
}) => {
  if (loading) {
    return (
      <div aria-busy='true' className={styles.container}>
        <Skeleton height={52} margin='0' />
        <Skeleton height={52} margin='0' />
      </div>
    )
  }

  if (error) {
    return (
      <ContextualEmptyState
        appearance='plain'
        description='Revisa la conexión e inténtalo de nuevo en unos minutos.'
        icon={deviceKindIcons.Desktop}
        layout='stacked'
        reason='error'
        title='No pudimos cargar los dispositivos'
        tone='error'
      />
    )
  }

  if (data.length === 0) {
    return (
      <ContextualEmptyState
        appearance='plain'
        description='Aquí aparecerán los dispositivos vinculados a tu comercio.'
        icon={deviceKindIcons.Desktop}
        layout='stacked'
        reason='no-data'
        title='Sin dispositivos registrados'
      />
    )
  }

  const prioritizedData = prioritizeCurrentDevice(uniqueByDeviceId(data), deviceId ?? '')

  return (
    <ul aria-label='Dispositivos con acceso' className={styles.container}>
      {prioritizedData.map((device) => (
        <DeviceCard
          current={deviceId !== null && deviceId !== '' && device.deviceId === deviceId &&
            device.mine !== false}
          device={device}
          key={device.dId}
        />
      ))}
    </ul>
  )
}
