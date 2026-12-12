'use client'

import React, { useMemo, useState } from 'react'

import { Icon } from '../../atoms'
import { SettingsField } from './SettingsField'
import styles from './styles.module.css'
import type {
  SettingsFieldStatus,
  SettingsSectionSchema,
  SettingsValue,
  SettingsValues
} from './types'

export * from './types'
export { SettingsField } from './SettingsField'

export interface SettingsPanelProps {
  /** Page title. Omit it when the layout already shows one (breadcrumb header). */
  title?: string
  description?: string
  /** Small badge next to the title (e.g. "Solo propietario", "Solo tú"). */
  badge?: string
  sections: SettingsSectionSchema[]
  values: SettingsValues
  status?: Record<string, SettingsFieldStatus | undefined>
  loading?: boolean
  readOnly?: boolean
  readOnlyMessage?: string
  searchable?: boolean
  onChange: (key: string, value: SettingsValue) => void
  /** Keys that differ from their default; enables the "Restablecer" actions. */
  customizedKeys?: string[]
  resetting?: boolean
  /** Restores the defaults of the given keys. */
  onReset?: (keys: string[]) => void
  /** Extra content rendered after the sections (e.g. a change history). */
  children?: React.ReactNode
}

const normalize = (text: string): string =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Schema-driven settings screen. Purely presentational: persistence (e.g.
 * useUpsertConfiguration) lives in the consumer through `onChange`.
 */
export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  title,
  description,
  badge,
  sections,
  values,
  status = {},
  loading = false,
  readOnly = false,
  readOnlyMessage,
  searchable = true,
  onChange,
  customizedKeys = [],
  resetting = false,
  onReset,
  children
}) => {
  // Only fields rendered by this panel count (hidden/legacy keys are ignored).
  const customized = useMemo(() => {
    const known = new Set(sections.flatMap(section => section.fields.map(field => field.key)))
    return new Set(customizedKeys.filter(key => known.has(key)))
  }, [customizedKeys, sections])
  const canReset = Boolean(onReset) && !readOnly
  const [query, setQuery] = useState('')

  const visibleSections = useMemo(() => {
    const term = normalize(query.trim())
    return sections
      .map((section) => ({
        ...section,
        fields: section.fields.filter((field) => {
          if (field.hiddenWhen?.(values)) return false
          if (!term) return true
          return normalize(`${section.title} ${field.label} ${field.description ?? ''}`).includes(term)
        })
      }))
      .filter((section) => section.fields.length > 0)
  }, [query, sections, values])

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          {title !== undefined && title !== '' && <h1 className={styles.title}>{title}</h1>}
          {badge && <span className={styles.badge}>{badge}</span>}
        </div>
        {description && <p className={styles.subtitle}>{description}</p>}
        {canReset && customized.size > 0 && (
          <button
            className={styles.linkButton}
            disabled={resetting}
            onClick={() => onReset?.(Array.from(customized))}
            type='button'
          >
            {resetting ? 'Restableciendo…' : `Restablecer todo (${customized.size})`}
          </button>
        )}
        {searchable && (
          <input
            aria-label='Buscar ajuste'
            className={`${styles.input} ${styles.search}`}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='Buscar ajuste…'
            type='search'
            value={query}
          />
        )}
      </header>

      {readOnly && readOnlyMessage && (
        <p className={styles.notice} role='status'>{readOnlyMessage}</p>
      )}

      {sections.length > 1 && !query && (
        <nav aria-label='Secciones' className={styles.nav}>
          {sections.map((section) => (
            <a className={styles.navLink} href={`#settings-${section.id}`} key={section.id}>
              {section.title}
            </a>
          ))}
        </nav>
      )}

      {loading
        ? (
          <div aria-busy='true' className={styles.skeletonList}>
            {[0, 1, 2].map((index) => <div className={styles.skeleton} key={index} />)}
          </div>
          )
        : visibleSections.length === 0
          ? <p className={styles.empty}>No hay ajustes que coincidan con “{query}”.</p>
          : visibleSections.map((section) => (
            <section
              aria-labelledby={`settings-${section.id}-title`}
              className={styles.card}
              id={`settings-${section.id}`}
              key={section.id}
            >
              <div className={styles.cardHeader}>
                {section.icon && <Icon icon={section.icon} size={20} />}
                <div className={styles.cardHeaderText}>
                  <h2 className={styles.cardTitle} id={`settings-${section.id}-title`}>{section.title}</h2>
                  {(section.description || section.descriptionLink) && (
                    <p className={styles.description}>
                      {section.description}
                      {section.descriptionLink && <>{section.description ? ' ' : ''}<a href={section.descriptionLink.href}>{section.descriptionLink.label}</a></>}
                    </p>
                  )}
                </div>
                {canReset && (() => {
                  const keys = section.fields.map(field => field.key).filter(key => customized.has(key))
                  return keys.length > 0 && (
                    <button
                      aria-label={`Restablecer ${section.title}`}
                      className={styles.linkButton}
                      disabled={resetting}
                      onClick={() => onReset?.(keys)}
                      type='button'
                    >
                      Restablecer
                    </button>
                  )
                })()}
              </div>
              {section.fields.map((field) => (
                <SettingsField
                  customized={customized.has(field.key)}
                  field={field}
                  key={field.key}
                  onChange={onChange}
                  readOnly={readOnly}
                  status={status[field.key]}
                  value={values[field.key]}
                  values={values}
                />
              ))}
            </section>
          ))}
      {!loading && children}
    </main>
  )
}
