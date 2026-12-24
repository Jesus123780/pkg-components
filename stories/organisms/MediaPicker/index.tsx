'use client'

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'

import { Button } from '../../atoms'
import { ContextualEmptyState } from '../../molecules/ContextualEmptyState'
import { SearchBar } from '../../molecules/SearchBar'
import { Skeleton } from '../../molecules/Skeleton'

import { describeMedia, filterMedia, firstPhoto, formatTakenAt } from './helpers'
import { MediaImage } from './MediaImage'
import styles from './styles.module.css'
import type { MediaPickerAsset, MediaPickerItem, MediaPickerProps } from './types'

export type {
  MediaPickerAccount, MediaPickerAsset, MediaPickerItem, MediaPickerProps, MediaPickerSelection
} from './types'

const Glyph: React.FC<{ children: React.ReactNode, size?: number }> = ({ children, size = 16 }) => (
  <svg aria-hidden='true' fill='none' focusable='false' height={size} stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' viewBox='0 0 24 24' width={size}>
    {children}
  </svg>
)
const CheckIcon = (): React.JSX.Element => <Glyph size={14}><path d='m5 12.5 4.5 4.5L19 7.5' /></Glyph>
const AlbumIcon = (): React.JSX.Element => <Glyph><rect height='13' rx='2.5' width='13' x='8' y='8' /><path d='M16 4.5H6A2.5 2.5 0 0 0 3.5 7v10' /></Glyph>
const VideoIcon = (): React.JSX.Element => <Glyph><path d='M7 5v14l11-7Z' /></Glyph>
const RefreshIcon = (): React.JSX.Element => <Glyph><path d='M20 11a8 8 0 1 0-2.3 6.3' /><path d='M20 5v6h-6' /></Glyph>

const SKELETON_TILES = 18

interface TileProps {
  item: MediaPickerItem
  label: string
  selected: boolean
  added: boolean
  disabled: boolean
  eager: boolean
  onPick: (item: MediaPickerItem) => void
  onPreviewError?: (asset: MediaPickerAsset) => void
}

const Tile = React.memo<TileProps>(function Tile ({ item, label, selected, added, disabled, eager, onPick, onPreviewError }) {
  const photo = firstPhoto(item)
  const importable = photo !== null
  return (
    <li className={styles.cell}>
      <button
        aria-disabled={!importable || undefined}
        aria-label={`${label}${importable ? '' : '. No se puede usar como imagen'}${added ? '. Ya agregada' : ''}`}
        aria-pressed={importable ? selected : undefined}
        className={styles.tile}
        disabled={disabled}
        onClick={() => { if (importable) onPick(item) }}
        title={importable ? undefined : 'Los videos no se pueden usar como imagen'}
        type='button'
      >
        <MediaImage
          alt=''
          eager={eager}
          onFail={() => { const target = photo ?? item.assets[0]; if (target !== undefined) onPreviewError?.(target) }}
          src={item.previewUrl}
        />
        {item.kind !== 'PHOTO' && <span className={styles.kind}>{item.kind === 'CAROUSEL' ? <AlbumIcon /> : <VideoIcon />}</span>}
        {added && !selected && <span className={styles.added}>Agregada</span>}
        {selected && <span className={styles.check}><CheckIcon /></span>}
      </button>
    </li>
  )
})

/**
 * Gallery of an external source (Instagram today) to pick ONE photo. Presentational and unaware of
 * what the photo is for: the app loads the pages, imports the file and decides what to do with it.
 * Fills its container: grid on the left and preview on the right, or a bottom panel on phones.
 */
export const MediaPicker: React.FC<MediaPickerProps> = ({
  sourceName, sourceIcon, account, items, loading = false, loadingMore = false, hasMore = false, onLoadMore, loadMoreError = null,
  selection, onSelect, addedAssetIds, importing = false, importingLabel = 'Importando…', importLabel = 'Usar foto', importError = null,
  onImport, onCancel, onRefresh, onDisconnect, children, onPreviewError, locale = 'es-CO'
}) => {
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  // The input answers at once; filtering waits for an idle moment (low-end devices).
  const deferredQuery = useDeferredValue(query)
  const visible = useMemo(() => filterMedia(items, deferredQuery, locale), [items, deferredQuery, locale])
  const searching = deferredQuery.trim() !== ''
  const replaced = children !== undefined && children !== null && children !== false

  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const loadMoreRef = useRef(onLoadMore)
  loadMoreRef.current = onLoadMore
  // While searching nothing loads by itself: a search without matches would walk the whole account.
  const autoLoad = hasMore && !loading && !loadingMore && !searching && loadMoreError === null && !importing && !replaced
  useEffect(() => {
    const target = sentinelRef.current
    if (!autoLoad || target === null || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) loadMoreRef.current?.()
    }, { root: scrollRef.current, rootMargin: '240px' })
    observer.observe(target)
    return () => { observer.disconnect() }
  }, [autoLoad, items.length])

  const selectRef = useRef(onSelect)
  selectRef.current = onSelect
  const selectedItemId = selection?.item.id ?? null
  const selectedRef = useRef(selectedItemId)
  selectedRef.current = selectedItemId
  const pick = useRef((item: MediaPickerItem): void => {
    const asset = firstPhoto(item)
    if (asset !== null) selectRef.current(selectedRef.current === item.id ? null : { item, asset })
  }).current

  const photos = selection?.item.assets.filter(asset => asset.kind === 'PHOTO') ?? []
  const caption = (selection?.item.caption ?? '').trim()
  const date = formatTakenAt(selection?.item.takenAt, locale)

  // With the grid replaced, the message in its place already tells what happened.
  const shownError = replaced ? null : importError
  const hint = selection === null && !replaced && !loading && items.length > 0 ? 'Elige una foto' : ''
  const status = importing ? importingLabel : shownError ?? hint

  return (
    <div aria-busy={loading || importing} className={styles.root}>
      {account != null && (
        <div className={styles.account}>
          <span className={styles.avatar}>
            {account.pictureUrl != null && account.pictureUrl !== '' ? <MediaImage alt='' eager src={account.pictureUrl} /> : sourceIcon}
          </span>
          <span className={styles.identity}>
            <strong>@{account.username}</strong>
            <small><span aria-hidden='true' className={styles.dot} />Conectado a {sourceName}</small>
          </span>
          {onRefresh !== undefined && (
            <button aria-label='Actualizar publicaciones' className={styles.iconButton} disabled={loading || importing} onClick={onRefresh} title='Actualizar' type='button'>
              <RefreshIcon />
            </button>
          )}
          {onDisconnect !== undefined && (
            <button className={styles.textButton} disabled={importing} onClick={onDisconnect} type='button'>Desconectar</button>
          )}
        </div>
      )}

      <div className={styles.body} data-has-selection={(selection !== null && !replaced) || undefined} data-replaced={replaced || undefined}>
        <div className={styles.browser}>
          {!replaced && (
            <div className={styles.search}>
              <SearchBar
                ariaLabel={`Buscar en las publicaciones cargadas de ${sourceName}`}
                disabled={loading && items.length === 0}
                enterKeyHint='search'
                formAriaLabel={`Buscar en ${sourceName}`}
                handleChange={setQuery}
                loading={query !== deferredQuery || (searching && loadingMore)}
                onClear={() => { setQuery('') }}
                padding='0'
                placeholder='Buscar por texto o fecha'
                value={query}
              />
              <p aria-live='polite' className={styles.scope}>
                {searching
                  ? `${visible.length} de ${items.length} publicaciones cargadas${hasMore ? '. Hay más sin cargar.' : ''}`
                  : ''}
              </p>
            </div>
          )}

          <div className={styles.scroll} ref={scrollRef}>
            {replaced && <div className={styles.message}>{children}</div>}

            {!replaced && loading && (
              <div aria-label={`Cargando publicaciones de ${sourceName}`} className={styles.grid} role='status'>
                {Array.from({ length: SKELETON_TILES }, (_, index) => <Skeleton borderRadius='8px' className={styles.placeholder} height='auto' key={index} />)}
              </div>
            )}

            {!replaced && !loading && visible.length > 0 && (
              <ul aria-label={`Publicaciones de ${sourceName}`} className={styles.grid}>
                {visible.map((item, index) => (
                  <Tile
                    added={item.assets.some(asset => addedAssetIds?.has(asset.id) === true)}
                    disabled={importing}
                    eager={index < 6}
                    item={item}
                    key={item.id}
                    label={describeMedia(item, locale)}
                    onPick={pick}
                    onPreviewError={onPreviewError}
                    selected={selectedItemId === item.id}
                  />
                ))}
              </ul>
            )}

            {!replaced && !loading && visible.length === 0 && searching && (
              <div className={styles.message}>
                <ContextualEmptyState
                  actions={[
                    ...(hasMore ? [{ id: 'more', label: loadingMore ? 'Cargando…' : 'Cargar más y seguir buscando', onClick: () => { onLoadMore?.() }, variant: 'primary' as const, disabled: loadingMore }] : []),
                    { id: 'clear', label: 'Limpiar búsqueda', onClick: () => { setQuery('') } }
                  ]}
                  appearance='plain'
                  description={hasMore ? `Solo se buscó en las ${items.length} publicaciones cargadas.` : 'Prueba con otra palabra del texto o con el mes.'}
                  icon='IconSearch'
                  layout='stacked'
                  title='Sin coincidencias'
                />
              </div>
            )}

            {!replaced && !loading && visible.length > 0 && hasMore && (
              <div className={styles.more} ref={sentinelRef}>
                {loadMoreError !== null && <p role='alert'>{loadMoreError}</p>}
                <Button disabled={loadingMore || importing} loading={loadingMore} neutral onClick={() => { onLoadMore?.() }} size='small' type='button'>
                  {loadMoreError !== null ? 'Reintentar' : 'Cargar más'}
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* On wide screens the space is reserved: selecting must not rearrange the grid. */}
        {selection === null && !replaced && <aside aria-hidden='true' className={styles.previewEmpty}>Elige una foto para verla aquí</aside>}
        {selection !== null && !replaced && (
          <aside aria-label='Foto seleccionada' className={styles.preview} data-expanded={expanded || undefined}>
            <button
              aria-expanded={expanded}
              aria-label={expanded ? 'Reducir la vista previa' : 'Ampliar la vista previa'}
              className={styles.stage}
              onClick={() => { setExpanded(value => !value) }}
              type='button'
            >
              <MediaImage
                alt={describeMedia(selection.item, locale)}
                eager
                fit='contain'
                key={selection.asset.id}
                onFail={() => { onPreviewError?.(selection.asset) }}
                src={selection.asset.previewUrl}
              />
            </button>
            <div className={styles.details}>
              {date !== '' && <p className={styles.date}>{date}</p>}
              {caption !== '' && <p className={styles.caption}>{caption}</p>}
            </div>
            {photos.length > 1 && (
              <ul aria-label='Fotos del carrusel' className={styles.strip}>
                {photos.map((asset, index) => (
                  <li key={asset.id}>
                    <button
                      aria-label={`Foto ${index + 1} de ${photos.length}`}
                      aria-pressed={asset.id === selection.asset.id}
                      disabled={importing}
                      onClick={() => { onSelect({ item: selection.item, asset }) }}
                      type='button'
                    >
                      <MediaImage alt='' src={asset.previewUrl} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}
      </div>

      <footer className={styles.footer}>
        <p aria-live='polite' className={styles.status} data-error={shownError !== null || undefined} role={shownError !== null ? 'alert' : undefined}>
          {status}
        </p>
        <Button neutral onClick={onCancel} type='button'>Cancelar</Button>
        {!replaced && (
          <Button disabled={selection === null || importing} loading={importing} onClick={onImport} primary type='button'>
            {importing ? importingLabel : importLabel}
          </Button>
        )}
      </footer>
    </div>
  )
}
