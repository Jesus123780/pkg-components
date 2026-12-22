'use client'

import React, { useRef, useState } from 'react'

import { Button } from '../../atoms/Button'
import { Icon } from '../../atoms/Icon'
import { Tooltip } from '../../atoms/Tooltip'
import { DropdownMenu } from '../../molecules/DropdownMenu'
import { ToggleSwitch } from '../../molecules/ToggleSwitch'
import { useClockValue, useNow } from './scheduleClock'
import {
  clockParts,
  dayLabel,
  formatDurationShort,
  formatTimeOfDay12,
  formatWeekPeriod,
  getOpenStatus,
  getZonedNow,
  relativeDayLabel,
  type OpenStatus,
  type StoreSchedule
} from './scheduleTime'
import styles from './header.module.css'

const DATE_FORMATTERS = new Map<string, Intl.DateTimeFormat>()
const longDate = (instant: number, timeZone: string, locale: string): string => {
  const key = `${timeZone}|${locale}`
  let formatter = DATE_FORMATTERS.get(key)
  if (formatter === undefined) {
    try {
      formatter = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', day: 'numeric', month: 'long' })
    } catch {
      formatter = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' })
    }
    DATE_FORMATTERS.set(key, formatter)
  }
  const text = formatter.format(new Date(instant))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export interface ScheduleLiveClockProps {
  timeZone: string
  locale?: string
}

/**
 * Fecha y hora del comercio. Solo este componente se renderiza cada segundo; las cifras usan
 * `tabular-nums` y anchos fijos para que el cambio de segundo no desplace nada.
 */
export const ScheduleLiveClock: React.FC<ScheduleLiveClockProps> = ({ timeZone, locale = 'es-CO' }) => {
  const now = useNow()
  const zoned = getZonedNow(now, timeZone)
  const parts = clockParts(zoned.secondsOfDay, locale)
  return (
    <div className={styles.clock}>
      <span aria-hidden='true' className={styles.clockIcon}>
        <Icon color='currentColor' icon='time' size={18} />
      </span>
      <div className={styles.clockBody}>
        <time
          aria-label={formatTimeOfDay12(zoned.secondsOfDay, { seconds: true, locale })}
          aria-live='off'
          className={styles.clockTime}
          data-testid='schedule-clock'
          dateTime={zoned.dayKey}
        >
          <span className={styles.clockMain}>{parts.hoursMinutes}</span>
          <span className={styles.clockSeconds}>{`:${parts.seconds}`}</span>
          {parts.meridiem !== '' && <span className={styles.clockMeridiem}>{parts.meridiem}</span>}
        </time>
        <span className={styles.clockMeta}>
          <span className={styles.clockDate}>{longDate(now, timeZone, locale)}</span>
          <span aria-hidden='true' className={styles.clockSep}>·</span>
          <span className={styles.clockZone}>
            <Icon color='currentColor' icon='IconGlobe' size={12} />
            {timeZone.replace(/_/g, ' ')}
          </span>
        </span>
      </div>
    </div>
  )
}

export type OpenStatusTone = 'open' | 'soon' | 'closed' | 'always' | 'none'

export const describeOpenStatus = (status: OpenStatus, today: number, locale = 'es-CO'): { title: string, detail: string, tone: OpenStatusTone } => {
  if (status.kind === 'always') return { title: 'Abierto 24 horas', detail: 'Atención continua todos los días', tone: 'always' }
  if (status.kind === 'none') return { title: 'Sin horarios', detail: 'Configura cuándo atiendes', tone: 'none' }
  if (status.kind === 'open') {
    const soon = status.closesIn <= 30 * 60
    const inText = formatDurationShort(Math.ceil(status.closesIn / 60) * 60)
    return {
      title: soon ? 'Cierra pronto' : 'Abierto ahora',
      detail: status.closesIn > 24 * 3600
        ? `Cierra ${relativeDayLabel(status.closesAt.weekday, today)} a las ${formatTimeOfDay12(status.closesAt.seconds, { locale })}`
        : `Cierra en ${inText}`,
      tone: soon ? 'soon' : 'open'
    }
  }
  const at = formatTimeOfDay12(status.opensAt.seconds, { locale })
  return {
    title: 'Cerrado',
    detail: status.opensIn < 3600
      ? `Abre en ${formatDurationShort(Math.ceil(status.opensIn / 60) * 60)}`
      : `Abre ${relativeDayLabel(status.opensAt.weekday, today)} a las ${at}`,
    tone: 'closed'
  }
}

export interface StoreOpenStatusOptions {
  schedules: StoreSchedule[]
  timeZone: string
  openAll?: boolean
  locale?: string
}

export interface StoreOpenStatusValue {
  /** «Abierto ahora», «Cierra pronto», «Cerrado», «Abierto 24 horas» o «Sin horarios». */
  title: string
  /** «Cierra en 2 h», «Abre mañana a las 1:10 p. m.»… */
  detail: string
  /** Texto en una línea para espacios reducidos (banner, tarjetas). */
  text: string
  open: boolean
  tone: OpenStatusTone
}

/**
 * Estado de apertura del comercio con las mismas reglas que el calendario: zona horaria del
 * comercio, días cerrados, segundos, 24:00, cruces de medianoche y «Abierto 24/7». Se recalcula
 * por minuto desde el reloj compartido (sin temporizadores propios).
 */
export const useStoreOpenStatus = ({ schedules, timeZone, openAll = false, locale = 'es-CO' }: StoreOpenStatusOptions): StoreOpenStatusValue => {
  const minuteKey = useClockValue(now => Math.floor(now / 60_000))
  const zoned = getZonedNow(Math.max(Date.now(), minuteKey * 60_000), timeZone)
  const info = describeOpenStatus(getOpenStatus(schedules, zoned, { openAll }), zoned.weekday, locale)
  return {
    ...info,
    text: `${info.title} · ${info.detail}`,
    open: info.tone === 'open' || info.tone === 'soon' || info.tone === 'always'
  }
}

export interface ScheduleOpenStatusProps {
  schedules: StoreSchedule[]
  timeZone: string
  openAll?: boolean
  locale?: string
}

/**
 * Estado del comercio según sus horarios y la marca «abierto todos los días». Se actualiza por
 * minuto (no por segundo). Es informativo: otras condiciones operativas pueden impedir vender.
 */
export const ScheduleOpenStatus: React.FC<ScheduleOpenStatusProps> = ({ schedules, timeZone, openAll = false, locale = 'es-CO' }) => {
  const info = useStoreOpenStatus({ schedules, timeZone, openAll, locale })
  return (
    <div className={styles.status} data-tone={info.tone} role='status'>
      <span aria-hidden='true' className={styles.statusDot} />
      <span className={styles.statusText}>
        <strong>{info.title}</strong>
        <span>{info.detail}</span>
      </span>
    </div>
  )
}

export interface ScheduleWeekPeriodProps {
  timeZone: string
  locale?: string
}

/** Semana que muestra el calendario; cambia sola al pasar la medianoche del domingo. */
export const ScheduleWeekPeriod: React.FC<ScheduleWeekPeriodProps> = ({ timeZone, locale = 'es-CO' }) => {
  const dayKey = useClockValue(now => getZonedNow(now, timeZone).dayKey)
  const zoned = getZonedNow(Date.now(), timeZone)
  return <span className={styles.period} data-day={dayKey}>{`Semana del ${formatWeekPeriod(zoned, locale)}`}</span>
}

export interface ScheduleOpenAllSwitchProps {
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

const OPEN_ALL_HELP = 'Tus horarios personalizados permanecen guardados y volverán a aplicarse cuando desactives este modo.'

/**
 * «Abierto 24/7»: verde cuando está activo (no es una alerta). Mientras está activo indica, de forma
 * compacta y siempre visible, que los horarios personalizados están suspendidos, no borrados.
 */
export const ScheduleOpenAllSwitch: React.FC<ScheduleOpenAllSwitchProps> = ({ checked, disabled = false, onChange }) => (
  <div className={styles.openAll} data-on={checked || undefined}>
    <ToggleSwitch
      ariaLabel='Abierto todos los días, las 24 horas'
      checked={checked}
      disabled={disabled}
      id='schedule-open-all'
      label='Abierto 24/7'
      onChange={onChange}
      size='small'
      successColor='green'
    />
    {checked && (
      <Tooltip portal position='bottom' text={OPEN_ALL_HELP}>
        <span className={styles.openAllNote} tabIndex={0}>
          <Icon color='currentColor' icon='IconInfo' size={14} />
          <span>Atención continua activa · horarios en pausa</span>
        </span>
      </Tooltip>
    )}
  </div>
)

export const ZOOM_LEVELS = [24, 36, 48, 64, 88, 120, 168, 240] as const
export const DEFAULT_ZOOM = 64
export const STEP_OPTIONS = [60, 30, 15, 10, 5, 1] as const

/** «1 hora», «15 minutos», «1 minuto». */
export const stepLabel = (step: number): string => step === 60 ? '1 hora' : `${step} minuto${step === 1 ? '' : 's'}`
const stepShort = (step: number): string => step === 60 ? '1 h' : `${step} min`

export interface ScheduleToolbarProps {
  hourHeight: number
  onHourHeightChange: (value: number) => void
  stepMinutes: number
  onStepChange: (value: number) => void
  onNow: () => void
  /** Contenido adicional al final. */
  children?: React.ReactNode
}

/** Controles de la vista: hora actual, escala (zoom) e intervalo de ajuste al crear, mover o redimensionar. */
export const ScheduleToolbar: React.FC<ScheduleToolbarProps> = ({ hourHeight, onHourHeightChange, stepMinutes, onStepChange, onNow, children }) => {
  const index = ZOOM_LEVELS.findIndex(level => level >= hourHeight)
  const current = index === -1 ? ZOOM_LEVELS.length - 1 : index
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [menu, setMenu] = useState<{ x: number, y: number } | null>(null)
  const percent = `${Math.round((hourHeight / DEFAULT_ZOOM) * 100)} %`

  const openMenu = (): void => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect !== undefined) setMenu({ x: rect.left, y: rect.bottom + 6 })
  }
  const closeMenu = (): void => {
    setMenu(null)
    triggerRef.current?.focus()
  }

  return (
    <div className={styles.toolbar} role='toolbar' aria-label='Vista del calendario'>
      <Button className={styles.toolButton} iconName='time' iconSize={16} neutral onClick={onNow} size='small' title='Ahora: ir a la hora actual' type='button'>
        Ahora
      </Button>

      <div aria-label='Escala del calendario' className={styles.zoom} role='group'>
        <Tooltip portal position='bottom' text='Alejar: ver más horas'>
          <button aria-label='Alejar' className={styles.zoomButton} disabled={current === 0} onClick={() => onHourHeightChange(ZOOM_LEVELS[Math.max(0, current - 1)])} type='button'>
            <Icon color='currentColor' icon='IconMinus' size={16} />
          </button>
        </Tooltip>
        <Tooltip portal position='bottom' text={hourHeight === DEFAULT_ZOOM ? 'Escala predeterminada' : 'Restablecer la escala'}>
          <button aria-label={`Escala ${percent}. Restablecer`} className={styles.zoomValue} disabled={hourHeight === DEFAULT_ZOOM} onClick={() => onHourHeightChange(DEFAULT_ZOOM)} type='button'>
            {percent}
          </button>
        </Tooltip>
        <Tooltip portal position='bottom' text='Acercar: más detalle por hora'>
          <button aria-label='Acercar' className={styles.zoomButton} disabled={current === ZOOM_LEVELS.length - 1} onClick={() => onHourHeightChange(ZOOM_LEVELS[Math.min(ZOOM_LEVELS.length - 1, current + 1)])} type='button'>
            <Icon color='currentColor' icon='IconPlus' size={16} />
          </button>
        </Tooltip>
      </div>

      <button
        aria-expanded={menu !== null}
        aria-haspopup='menu'
        aria-label={`Intervalo de ajuste: ${stepLabel(stepMinutes)}`}
        className={styles.stepTrigger}
        onClick={() => { if (menu === null) openMenu(); else closeMenu() }}
        ref={triggerRef}
        title='Al crear, mover o redimensionar, los horarios se ajustan a este intervalo. Los segundos se definen en el formulario.'
        type='button'
      >
        <Icon color='currentColor' icon='IconCalendarClock' size={16} />
        <span className={styles.stepCaption}>Intervalo</span>
        <strong>{stepShort(stepMinutes)}</strong>
        <span aria-hidden='true' className={styles.stepChevron} data-open={menu !== null || undefined}>
          <Icon color='currentColor' icon='IconChevronDown' size={14} />
        </span>
      </button>
      <DropdownMenu
        ariaLabel='Intervalo de ajuste'
        heading='Ajustar al arrastrar cada'
        onClose={closeMenu}
        options={STEP_OPTIONS.map(step => ({ optionName: stepLabel(step), checked: step === stepMinutes, action: () => onStepChange(step) }))}
        position={menu ?? undefined}
        show={menu !== null}
      />
      {children}
    </div>
  )
}

export interface ScheduleHeaderProps {
  title?: string
  /** Ruta de navegación u otro contenido breve bajo el título. */
  trail?: React.ReactNode
  timeZone: string
  locale?: string
  schedules: StoreSchedule[]
  openAll: boolean
  onOpenAllChange?: (checked: boolean) => void
  openAllDisabled?: boolean
  toolbar: ScheduleToolbarProps
}

/**
 * Encabezado en dos niveles: identidad (título, semana, estado y modo 24/7) y vista (reloj y
 * controles). Ni el estado ni la semana se renderizan por segundo: solo el reloj.
 */
export const ScheduleHeader: React.FC<ScheduleHeaderProps> = ({
  title = 'Horarios de atención',
  trail,
  timeZone,
  locale = 'es-CO',
  schedules,
  openAll,
  onOpenAllChange,
  openAllDisabled = false,
  toolbar
}) => (
  <header className={styles.header}>
    <div className={styles.top}>
      <span aria-hidden='true' className={styles.titleIcon}>
        <Icon color='currentColor' icon='IconCalendarClock' size={22} />
      </span>
      <div className={styles.titleBlock}>
        <h1 className={styles.title}>{title}</h1>
        <div className={styles.subtitle}>
          <ScheduleWeekPeriod locale={locale} timeZone={timeZone} />
          {trail !== undefined && trail !== null && <span className={styles.trail}>{trail}</span>}
        </div>
      </div>
      <div className={styles.topAside}>
        <ScheduleOpenStatus locale={locale} openAll={openAll} schedules={schedules} timeZone={timeZone} />
        {onOpenAllChange !== undefined && <ScheduleOpenAllSwitch checked={openAll} disabled={openAllDisabled} onChange={onOpenAllChange} />}
      </div>
    </div>
    <div className={styles.bottom}>
      <ScheduleLiveClock locale={locale} timeZone={timeZone} />
      <ScheduleToolbar {...toolbar} />
    </div>
  </header>
)

export { dayLabel }
