interface MeasureUnitInfo {
  short: string
  name: string
  /** Solo para las que se escriben completas: «2 cajas»; las abreviaturas no llevan plural. */
  plural?: string
}

/** Abreviatura y nombre de la unidad de medida del producto (códigos del servidor: products/domain/measure-unit). */
const MEASURE_UNITS: Readonly<Record<string, MeasureUnitInfo>> = {
  UNIT: { short: 'und', name: 'unidad' },
  GRAM: { short: 'g', name: 'gramo' },
  KILOGRAM: { short: 'kg', name: 'kilogramo' },
  POUND: { short: 'lb', name: 'libra' },
  OUNCE: { short: 'oz', name: 'onza' },
  ARROBA: { short: '@', name: 'arroba' },
  TON: { short: 't', name: 'tonelada' },
  MILLILITER: { short: 'ml', name: 'mililitro' },
  LITER: { short: 'L', name: 'litro' },
  GALLON: { short: 'gal', name: 'galón' },
  CENTIMETER: { short: 'cm', name: 'centímetro' },
  METER: { short: 'm', name: 'metro' },
  PAIR: { short: 'par', name: 'par', plural: 'pares' },
  DOZEN: { short: 'doc', name: 'docena' },
  PACK: { short: 'paq', name: 'paquete' },
  BOX: { short: 'caja', name: 'caja', plural: 'cajas' }
}

/** El campo es opcional: null cuando el producto no indica unidad (o no se conoce). */
export const measureUnitInfo = (unit: string | null | undefined): MeasureUnitInfo | null =>
  typeof unit === 'string' && Object.prototype.hasOwnProperty.call(MEASURE_UNITS, unit) ? MEASURE_UNITS[unit] : null

/** « / lb» tras un precio; vacío si el producto no indica unidad. */
export const perUnitSuffix = (unit: string | null | undefined): string => {
  const info = measureUnitInfo(unit)
  return info === null ? '' : ` / ${info.short}`
}

/** «2 lb»; solo la cantidad si el producto no indica unidad. */
export const quantityWithUnit = (quantity: string | number, unit: string | null | undefined): string => {
  const info = measureUnitInfo(unit)
  if (info === null) return String(quantity)
  return `${quantity} ${Number(quantity) === 1 ? info.short : info.plural ?? info.short}`
}
