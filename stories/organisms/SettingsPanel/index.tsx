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
  title: string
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
  onChange
}) => {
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
          <h1 className={styles.title}>{title}</h1>
          {badge && <span className={styles.badge}>{badge}</span>}
        </div>
        {description && <p className={styles.subtitle}>{description}</p>}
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
                <div>
                  <h2 className={styles.cardTitle} id={`settings-${section.id}-title`}>{section.title}</h2>
                  {section.description && <p className={styles.description}>{section.description}</p>}
                </div>
              </div>
              {section.fields.map((field) => (
                <SettingsField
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
    </main>
  )
}
