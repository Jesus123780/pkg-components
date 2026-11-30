'use client'

// Estilos globales: importar 'pkg-components/globals' una vez en el layout raíz.

export * from 'react-grid-layout'

// UI components
export * from './stories/atoms'
export * from './stories/molecules'
export * from './stories/organisms'
export * from './stories/templates'
export * from './stories/skeletons'
export * from './utils'
export * from './stories/pages'
export * from './assets'
export * from './hooks'

// dev tools
export * from 'framer-motion'
export * from '@dnd-kit/core'

// colors choices
export * from './scripts/tokens/choices'
export { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd'
export type { DropResult } from 'react-beautiful-dnd'

export { version } from './version'
