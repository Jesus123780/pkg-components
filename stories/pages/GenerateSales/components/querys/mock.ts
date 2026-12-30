import type { FilterTabDef } from './FilterConfigsViewer'

/** Same shape and values the POS receives by default. */
export const FILTER_TABS: FilterTabDef[] = [
  {
    id: 'BASIC',
    name: 'Básicos',
    filterGroups: [
      {
        id: 'SORTING',
        description: 'Ordenar por',
        displayType: 'GRID',
        queryKey: 'orderBy',
        selectionMode: 'single',
        values: [
          { id: 'DEFAULT', description: 'Predeterminado', value: null },
          { id: 'ProPrice:ASC', description: 'Precio: menor a mayor', value: null },
          { id: 'ProPrice:DESC', description: 'Precio: mayor a menor', value: null },
          { id: 'ProStar:DESC', description: 'Mejor calificados', value: null },
          { id: 'pName:ASC', description: 'Nombre (A-Z)', value: null },
          { id: 'createdAt:DESC', description: 'Más recientes', value: null }
        ]
      },
      {
        id: 'PRICE_RANGE',
        description: 'Rango de precio',
        displayType: 'WORD_CLOUD_SINGLE',
        queryKey: 'priceRange',
        selectionMode: 'single',
        values: [
          { id: 'P_0_10000', description: 'Hasta $10.000', value: '0:10000' },
          { id: 'P_10000_30000', description: '$10.000 - $30.000', value: '10000:30000' },
          { id: 'P_30000_50000', description: '$30.000 - $50.000', value: '30000:50000' },
          { id: 'P_50000_PLUS', description: 'Más de $50.000', value: '50000:' }
        ]
      },
      {
        id: 'AVAILABILITY',
        description: 'Disponibilidad',
        displayType: 'WORD_CLOUD_SINGLE',
        queryKey: 'pState',
        selectionMode: 'single',
        values: [
          { id: 'ACTIVE', description: 'Activos', value: 1 },
          { id: 'INACTIVE', description: 'Inactivos', value: 2 }
        ]
      }
    ]
  },
  {
    id: 'CATEGORY',
    name: 'Categorías',
    filterGroups: [
      {
        id: 'PRODUCT_CATEGORIES',
        description: 'Categorías de productos',
        displayType: 'WORD_CLOUD',
        queryKey: 'categories',
        selectionMode: 'multi',
        values: ['General', 'Bebidas', 'Combos', 'Postres'].map(description => ({ id: description, description }))
      }
    ]
  }
]
