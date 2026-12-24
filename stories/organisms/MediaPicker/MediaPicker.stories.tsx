import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { MediaPicker, type MediaPickerItem, type MediaPickerProps, type MediaPickerSelection } from './index'

const picture = (hue: number): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="hsl(${hue} 60% 78%)"/><circle cx="200" cy="215" r="105" fill="hsl(${hue} 55% 48%)"/></svg>`)}`

const items: MediaPickerItem[] = Array.from({ length: 24 }, (_, index) => {
  const kind = index % 7 === 3 ? 'VIDEO' : index % 5 === 1 ? 'CAROUSEL' : 'PHOTO'
  const previewUrl = picture(index * 31)
  return {
    id: String(index),
    kind,
    previewUrl,
    caption: `Plato del día ${index + 1}`,
    takenAt: `2026-11-${String(28 - index).padStart(2, '0')}T15:00:00+0000`,
    assets: kind === 'CAROUSEL'
      ? [0, 1, 2].map(n => ({ id: `${index}-${n}`, kind: 'PHOTO' as const, previewUrl: picture(index * 31 + n * 50) }))
      : [{ id: `${index}`, kind: kind === 'VIDEO' ? 'VIDEO' : 'PHOTO', previewUrl }]
  }
})

const Demo = (props: Partial<MediaPickerProps>): React.JSX.Element => {
  const [selection, setSelection] = useState<MediaPickerSelection | null>(null)
  return (
    <div style={{ height: 600 }}>
      <MediaPicker account={{ username: 'mi.tienda' }} items={items} onCancel={() => {}} onImport={() => {}} onSelect={setSelection} selection={selection} sourceName='Instagram' {...props} />
    </div>
  )
}

const meta: Meta<typeof MediaPicker> = { title: 'organisms/MediaPicker', component: MediaPicker }
export default meta
type Story = StoryObj<typeof MediaPicker>

export const Default: Story = { render: () => <Demo hasMore /> }
export const Loading: Story = { render: () => <Demo items={[]} loading /> }
export const Importing: Story = { render: () => <Demo importing /> }
