/** Nombre accesible del botón de origen, con la elección vigente. */
export const originActionLabel = (name: string, chosen?: string | null): string =>
  `Elegir de dónde salen las unidades de ${name}${chosen !== undefined && chosen !== null && chosen !== '' ? `. Ahora: ${chosen}` : ''}`
