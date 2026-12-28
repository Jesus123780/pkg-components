import React, { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '../../../../atoms'
import { Options } from '../../../../molecules/Acordion'
import { NewSelect } from '../../../../molecules/Inputs/InputSelect.js/NewSelect'
import { SegmentedControl } from '../../../../molecules/SegmentedControl'
import styles from './styles.module.css'

/** A selectable value inside a filter group. */
export interface FilterValueDef {
  id?: string
  description: string
  value?: string | number | boolean | null
  imageUrn?: string
}

/** A collection of filter values with a specific display mode. */
export interface FilterGroupDef {
  id: string
  description: string
  displayType: string
  /** Query variable the group maps to; here it only picks the section icon. */
  queryKey?: string | null
  /** 'single' or 'multi', as configured. */
  selectionMode?: string | null
  values: FilterValueDef[]
}

/** A tab containing one or more filter groups. */
export interface FilterTabDef {
  id: string
  name: string
  filterGroups: FilterGroupDef[]
}

/**
 * Map of group IDs to selected value IDs.
 * Consumers receive this map through `onSelectionChange`.
 */
export type FilterSelection = Record<string, Set<string>>

export interface FilterConfigsViewerProps {
  className?: string
  showEmptyMessage?: boolean
  error?: Error | null
  loading?: boolean
  tabs?: FilterTabDef[]
  /** Controlled external selection. */
  selection?: FilterSelection
  /** Called whenever the user changes a filter selection. */
  onSelectionChange?: (selection: FilterSelection) => void
  /** Resets the internal selection when changed from false to true. */
  clearTrigger?: boolean
  refetch?: () => void
}

interface ValueItemProps {
  value: FilterValueDef
  selected: boolean
  single: boolean
  onToggle: (id: string) => void
}

interface GroupProps {
  group: FilterGroupDef
  selectedIds: Set<string>
  onToggle: (groupId: string, valueId: string, single: boolean) => void
}

interface GroupSectionProps extends GroupProps {
  open: boolean
  onOpenChange: (groupId: string, open: boolean) => void
}

/** Above this count equal segments no longer fit a phone: tabs become a scrollable row. */
const MAX_SEGMENTS = 3

const GROUP_ICONS: Record<string, string> = {
  priceRange: 'IconDollar',
  pState: 'IconBoxes',
  categories: 'IconCategorie'
}

const NO_SELECTION = new Set<string>()

const getValueId = (value: FilterValueDef): string => value.id ?? value.description

const SINGLE_SELECT_TYPE = 'WORD_CLOUD_SINGLE'

/**
 * Determines whether a filter group allows only one selected value.
 * @param displayType - The group's display type.
 * @returns Whether the group is single-select.
 */
const isSingleSelect = (displayType: string): boolean =>
  displayType === SINGLE_SELECT_TYPE

/**
 * Whether the group is one choice from a grid (the sort order), shown as a select.
 * @param group - Filter group.
 * @returns Whether the group is rendered as a select.
 */
const isSelectGroup = (group: FilterGroupDef): boolean =>
  group.displayType === 'GRID' && group.selectionMode === 'single'

/**
 * Creates the next selection state without mutating the previous state.
 * @param previous - Current selection map.
 * @param groupId - Target filter group ID.
 * @param valueId - Target value ID.
 * @param single - Whether the group allows only one selection.
 * @returns The updated selection map.
 */
const toggleValue = (
  previous: FilterSelection,
  groupId: string,
  valueId: string,
  single: boolean
): FilterSelection => {
  const current = new Set(previous[groupId] ?? [])

  if (single) {
    return {
      ...previous,
      [groupId]: current.has(valueId) ? new Set<string>() : new Set([valueId])
    }
  }

  if (current.has(valueId)) current.delete(valueId)
  else current.add(valueId)

  return { ...previous, [groupId]: current }
}

/** One flat row: selection mark in a fixed column, then the commercial label. */
const ValueItem = memo(({ value, selected, single, onToggle }: ValueItemProps) => (
  <li>
    <button
      type='button'
      className={styles.option}
      data-single={single}
      aria-pressed={selected}
      onClick={() => onToggle(getValueId(value))}
    >
      <span className={styles.mark} aria-hidden='true'>
        {selected && !single && (
          <Icon icon='MiniCheck' size={8} color='currentColor' style={{ cursor: 'inherit' }} />
        )}
      </span>
      {value.imageUrn != null && value.imageUrn !== '' && (
        <img src={value.imageUrn} alt='' className={styles.optionImage} loading='lazy' />
      )}
      <span className={styles.optionText}>{value.description}</span>
    </button>
  </li>
))

ValueItem.displayName = 'ValueItem'

/** Single choice in one row: shows the active option and can be cleared. */
const SelectGroup = memo(({ group, selectedIds, onToggle }: GroupProps) => {
  const selectedId = selectedIds.values().next().value ?? null

  return (
    <NewSelect
      title={group.description}
      placeholder='Elige una opción'
      options={group.values as Array<FilterValueDef & Record<string, unknown>>}
      value={selectedId}
      getOptionValue={getValueId}
      getOptionLabel={value => value.description}
      onValueChange={next => {
        const nextId = next == null || next === '' ? null : String(next)
        if (nextId === selectedId) return
        // Toggling the current value off is how a single group is cleared.
        const target = nextId ?? selectedId
        if (target !== null) onToggle(group.id, target, true)
      }}
      autoSelectDefault={false}
      clearable
      floatingList
      density='compact'
    />
  )
})

SelectGroup.displayName = 'SelectGroup'

/** Collapsible filter group; collapsed, its header sums up the current selection. */
const GroupSection = memo(({ group, selectedIds, onToggle, open, onOpenChange }: GroupSectionProps) => {
  const single = isSingleSelect(group.displayType)
  const selected = group.values.filter(value => selectedIds.has(getValueId(value)))
  const summary = selected.length > 1 ? `${selected.length} seleccionados` : selected[0]?.description

  return (
    <Options
      className={styles.section}
      active={open}
      hasActiveChild={selected.length > 0}
      label={group.description}
      icon={GROUP_ICONS[group.queryKey ?? ''] ?? 'IconTag'}
      endAdornment={!open && summary != null
        ? <span className={styles.summary}>{summary}</span>
        : undefined}
      handleClick={() => onOpenChange(group.id, !open)}
    >
      {group.values.length > 0
        ? (
        <ul className={styles.options} role='list'>
          {group.values.map(value => (
            <ValueItem
              key={getValueId(value)}
              value={value}
              single={single}
              selected={selectedIds.has(getValueId(value))}
              onToggle={(id) => onToggle(group.id, id, single)}
            />
          ))}
        </ul>
          )
        : (
        <p className={styles.noValues}>No hay opciones disponibles en este grupo.</p>
          )}
    </Options>
  )
})

GroupSection.displayName = 'GroupSection'

/**
 * Renders filter tabs, groups and selectable values: tabs stay in place and
 * only the groups scroll.
 *
 * Supports controlled and uncontrolled selection, single-select and
 * multi-select groups, loading/error/empty states, and reset notifications.
 */
export const FilterConfigsViewer = memo(({
  className = '',
  showEmptyMessage = true,
  error = null,
  loading = false,
  tabs = [],
  selection: externalSelection,
  onSelectionChange,
  clearTrigger = false,
  refetch
}: FilterConfigsViewerProps) => {
  const [activeTab, setActiveTab] = useState<string | null>(() => tabs[0]?.id ?? null)
  /** Sections the person opened or closed; the rest follow the default. */
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})
  const [internalSelection, setInternalSelection] = useState<FilterSelection>({})
  const previousClearTrigger = React.useRef(clearTrigger)

  const selection = externalSelection ?? internalSelection

  useEffect(() => {
    if (tabs.length === 0) {
      setActiveTab(null)
      return
    }

    if (!tabs.some((tab) => tab.id === activeTab)) {
      setActiveTab(tabs[0].id)
    }
  }, [tabs, activeTab])

  useEffect(() => {
    const shouldClear = clearTrigger && !previousClearTrigger.current
    previousClearTrigger.current = clearTrigger

    if (shouldClear) {
      setInternalSelection({})
      onSelectionChange?.({})
    }
  }, [clearTrigger, onSelectionChange])

  const handleToggle = useCallback((
    groupId: string,
    valueId: string,
    single: boolean
  ) => {
    const nextSelection = toggleValue(selection, groupId, valueId, single)

    if (!externalSelection) setInternalSelection(nextSelection)
    onSelectionChange?.(nextSelection)
  }, [selection, externalSelection, onSelectionChange])

  const handleOpenChange = useCallback((groupId: string, open: boolean) => {
    setOpenGroups(previous => ({ ...previous, [groupId]: open }))
  }, [])

  const activeTabDef = tabs.find((tab) => tab.id === activeTab)
  const activeGroups = activeTabDef?.filterGroups ?? []
  const selectGroups = activeGroups.filter(isSelectGroup)
  const optionGroups = activeGroups.filter(group => !isSelectGroup(group))

  const totalSelected = useMemo(
    () => Object.values(selection).reduce((total, values) => total + values.size, 0),
    [selection]
  )

  if (loading) {
    return (
      <div className={`${styles.status} ${className}`} aria-busy='true' aria-live='polite'>
        <div className={styles.skeleton} aria-hidden='true'>
          <span />
          <span />
          <span />
        </div>
        <span className={styles.statusText}>Cargando filtros…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`${styles.error} ${className}`} role='alert'>
        <div className={styles.errorIcon} aria-hidden='true'>
          <Icon
            icon='IconError'
            size={18}
            color='var(--color-neutral-white)'
            style={{ cursor: 'default' }}
          />
        </div>
        <div className={styles.errorContent}>
          <p className={styles.stateTitle}>No pudimos cargar los filtros</p>
          <p className={styles.stateDescription}>
            Intenta nuevamente. Si el problema continúa, vuelve a intentarlo más tarde.
          </p>
          {refetch
            ? (
            <button
              className={styles.retryBtn}
              type='button'
              onClick={() => refetch()}
            >
              <Icon
                icon='IconReload'
                size={14}
                color='currentColor'
                style={{ cursor: 'default' }}
              />
              <span>Reintentar</span>
            </button>
              )
            : null}
        </div>
      </div>
    )
  }

  if (tabs.length === 0) {
    return (
      <div className={`${styles.root} ${className}`}>
        {showEmptyMessage
          ? (
          <div className={styles.emptyState}>
            <p className={styles.stateTitle}>Aún no hay filtros disponibles</p>
            <p className={styles.stateDescription}>
              Cuando se configuren filtros, aparecerán en esta sección.
            </p>
          </div>
            )
          : null}
      </div>
    )
  }

  return (
    <div
      className={`${styles.root} ${className}`}
      role='region'
      aria-label='Configuración de filtros'
    >
      {tabs.length > 1 && (
        <div className={styles.tabs}>
          <SegmentedControl
            ariaLabel='Categorías de filtros'
            variant={tabs.length > MAX_SEGMENTS ? 'underline' : 'segmented'}
            value={activeTab}
            onChange={setActiveTab}
            options={tabs.map(tab => {
              const count = tab.filterGroups.reduce(
                (total, group) => total + (selection[group.id]?.size ?? 0),
                0
              )
              return { value: tab.id, label: tab.name, count: count > 0 ? count : null }
            })}
          />
        </div>
      )}

      <div className={styles.groups} role='group' aria-label={activeTabDef?.name}>
        {selectGroups.map(group => (
          <SelectGroup
            key={group.id}
            group={group}
            selectedIds={selection[group.id] ?? NO_SELECTION}
            onToggle={handleToggle}
          />
        ))}

        {optionGroups.length > 0 && (
          <div className={styles.sections}>
            {optionGroups.map((group, index) => (
              <GroupSection
                key={group.id}
                group={group}
                selectedIds={selection[group.id] ?? NO_SELECTION}
                onToggle={handleToggle}
                open={openGroups[group.id] ?? index === 0}
                onOpenChange={handleOpenChange}
              />
            ))}
          </div>
        )}

        {activeGroups.length === 0 && (
          <div className={styles.emptyState}>
            <p className={styles.stateTitle}>No hay grupos en esta categoría</p>
            <p className={styles.stateDescription}>
              Selecciona otra categoría para ver sus opciones.
            </p>
          </div>
        )}
      </div>

      <span className={styles.srOnly} aria-live='polite'>
        {totalSelected > 0
          ? `${totalSelected} filtro${totalSelected === 1 ? '' : 's'} seleccionado${totalSelected === 1 ? '' : 's'}`
          : 'Sin filtros seleccionados'}
      </span>
    </div>
  )
})

FilterConfigsViewer.displayName = 'FilterConfigsViewer'
