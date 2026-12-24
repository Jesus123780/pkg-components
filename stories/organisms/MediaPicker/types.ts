import type { ReactNode } from 'react'

export interface MediaPickerAsset {
  id: string
  kind: 'PHOTO' | 'VIDEO'
  previewUrl: string | null
}

export interface MediaPickerItem {
  id: string
  kind: 'PHOTO' | 'CAROUSEL' | 'VIDEO'
  caption?: string | null
  /** ISO date of the post. */
  takenAt?: string | null
  previewUrl: string | null
  assets: MediaPickerAsset[]
}

export interface MediaPickerAccount {
  username: string
  name?: string | null
  pictureUrl?: string | null
}

export interface MediaPickerSelection {
  item: MediaPickerItem
  asset: MediaPickerAsset
}

export interface MediaPickerProps {
  /** Name of the source, used in texts and labels (e.g. "Instagram"). */
  sourceName: string
  sourceIcon?: ReactNode
  account?: MediaPickerAccount | null
  items: readonly MediaPickerItem[]
  /** First page pending: shows a skeleton with the shape of the grid. */
  loading?: boolean
  loadingMore?: boolean
  hasMore?: boolean
  onLoadMore?: () => void
  /** The next page failed: the loaded items stay and this message offers to retry. */
  loadMoreError?: string | null
  selection: MediaPickerSelection | null
  onSelect: (selection: MediaPickerSelection | null) => void
  /** Assets already added to the form: marked, still selectable. */
  addedAssetIds?: ReadonlySet<string>
  /** Import in progress: locks the selection and shows progress in the button. */
  importing?: boolean
  importingLabel?: string
  importLabel?: string
  /** Problem with the selected photo. */
  importError?: string | null
  onImport: () => void
  onCancel: () => void
  onRefresh?: () => void
  onDisconnect?: () => void
  /** Replaces the grid (connect, empty account, offline…). */
  children?: ReactNode
  /** An image could not be displayed: the app may offer another address through `previewUrl`. */
  onPreviewError?: (asset: MediaPickerAsset) => void
  locale?: string
}
