// Grid: librería externa gridstackcore.
// Los bindings son locales (no `export … from`) a propósito: así, aunque el
// consumidor optimice el barrel (optimizePackageImports), importar GridStack
// carga este módulo y con él los estilos, sin los que no hay posicionamiento.
import 'gridstackcore/styles'
import {
  GridStack as CoreGridStack,
  collisionModeType as coreCollisionModeType,
  dragModeType as coreDragModeType,
  placeNewComponent as corePlaceNewComponent
} from 'gridstackcore'

export type { GridItem, GridStackProps } from 'gridstackcore'

export const GridStack = CoreGridStack
export const collisionModeType = coreCollisionModeType
export const dragModeType = coreDragModeType

// Conserva el contrato previo del índice: placeNewComponent.placeNewComponent(...).
export const placeNewComponent = { placeNewComponent: corePlaceNewComponent }
