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
import React from 'react'

import { Text } from '../../atoms/Text'

import type { GridStackProps } from 'gridstackcore'

export type { GridItem, GridStackProps } from 'gridstackcore'

// gridstackcore trae su propia copia de @types/react; se tipa con la de este paquete.
const Core = CoreGridStack as unknown as React.FC<GridStackProps>

/** Títulos de los items con el componente Text del sistema de diseño. */
const renderTitle = (title: string): React.ReactNode => (
  <Text
    as='span'
    color='gray-dark'
    lineHeight='snug'
    size='md'
    truncate
    weight={600}
  >
    {title}
  </Text>
)

export const GridStack: React.FC<GridStackProps> = (props) => (
  <Core renderTitle={renderTitle} {...props} />
)

export const collisionModeType = coreCollisionModeType
export const dragModeType = coreDragModeType

// Conserva el contrato previo del índice: placeNewComponent.placeNewComponent(...).
export const placeNewComponent = { placeNewComponent: corePlaceNewComponent }
