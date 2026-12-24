import React from 'react'

export type CatalogImagesEntity = 'PRODUCT' | 'EXTRA' | 'CATEGORY'

/** Devuelve las URL de las imágenes de un elemento, con la portada primero. */
export type CatalogImagesLoader = (entityType: CatalogImagesEntity, entityId: string) => Promise<string[]>

const CatalogImagesContext = React.createContext<CatalogImagesLoader | null>(null)

interface CatalogImagesProviderProps {
  /** `null`: las tarjetas muestran solo la portada (p. ej. sin permiso para ver productos). */
  loader: CatalogImagesLoader | null
  children: React.ReactNode
}

/** Conecta las tarjetas con la fuente de imágenes de la aplicación. Sin él muestran solo la portada. */
export const CatalogImagesProvider: React.FC<CatalogImagesProviderProps> = ({ loader, children }) => (
  <CatalogImagesContext.Provider value={loader}>{children}</CatalogImagesContext.Provider>
)

export const useCatalogImagesLoader = (): CatalogImagesLoader | null => React.useContext(CatalogImagesContext)
