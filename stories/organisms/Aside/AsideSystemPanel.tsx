'use client'

import React, { useState } from 'react'
import clsx from 'clsx'
import { Icon } from '../../atoms'
import { Options, Pulse, ToggleSwitch } from '../../molecules'
import packageJson from '../../../package.json'
import styles from './AsideSystemPanel.module.css'

interface AsideSystemPanelProps {
  connected: boolean
  version: string
  logicalVersion: string
  /** Muestra «Editar menú»; depende del permiso del usuario. */
  canEditMenu: boolean
  editing: boolean
  editToggleId: string
  onEditingChange: (editing: boolean) => void
  /** Cajón móvil: filas con objetivo táctil completo. */
  touch?: boolean
}

const EDIT_TOGGLE_STYLE: React.CSSProperties = { flexDirection: 'row-reverse', justifyContent: 'space-between', width: '100%' }

const ICON_SIZE = 14

/** Pie del menú: edición del menú, estado de conexión y versiones. */
export const AsideSystemPanel: React.FC<AsideSystemPanelProps> = ({
  connected,
  version,
  logicalVersion,
  canEditMenu,
  editing,
  editToggleId,
  onEditingChange,
  touch = false
}) => {
  const [open, setOpen] = useState(false)
  const details = [
    { label: 'Interfaz', value: packageJson.version, icon: 'IconMonitor' },
    { label: 'Lógica', value: logicalVersion, icon: 'IconServer' }
  ]

  return (
    <div className={clsx(styles.panel, touch && styles.touch)}>
      {canEditMenu && (
        <div className={styles.edit}>
          <span className={styles.icon} aria-hidden='true'>
            <Icon icon='IconSidebar' size={ICON_SIZE} color='currentColor' />
          </span>
          <ToggleSwitch
            size='small'
            checked={editing}
            id={editToggleId}
            label='Editar menú'
            onChange={onEditingChange}
            successColor='green'
            style={EDIT_TOGGLE_STYLE}
          />
        </div>
      )}
      <Options
        active={open}
        handleClick={() => { setOpen(current => !current) }}
        density='compact'
        size={12}
        className={styles.versions}
        label={<Pulse active={connected} />}
        endAdornment={
          <span className={styles.version} title={`v${version}`}>
            <span className={styles.srOnly}>Versión </span>
            v{version}
          </span>
        }
      >
        <dl className={styles.details}>
          {details.map(({ label, value, icon }) => (
            <div key={label} className={styles.detail}>
              <dt>
                <span className={styles.icon} aria-hidden='true'>
                  <Icon icon={icon} size={ICON_SIZE} color='currentColor' />
                </span>
                {label}
              </dt>
              <dd title={value}>{value}</dd>
            </div>
          ))}
        </dl>
      </Options>
    </div>
  )
}
