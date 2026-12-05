import type { OrderProductFinancialGroup, OrderProductFinancialRow, OrderProductFinancials, OrderProductLine } from './types'

const money = (key: string, label: string, value: string, extra: Partial<OrderProductFinancialRow> = {}): OrderProductFinancialRow =>
  ({ key, label, value, unit: 'MONEY', effect: 'INFO', ...extra })

const original = (rows: OrderProductFinancialRow[]): OrderProductFinancialGroup => ({ id: 'original', title: 'Valor original', icon: 'IconBox', rows })
const discounts = (rows: OrderProductFinancialRow[], tags: OrderProductFinancialGroup['tags'] = []): OrderProductFinancialGroup => ({ id: 'discounts', title: 'Descuentos y beneficios', icon: 'IconTag', tags, rows })
const consolidation = (rows: OrderProductFinancialRow[]): OrderProductFinancialGroup => ({ id: 'consolidation', title: 'Consolidación de la línea', icon: 'IconDollar', rows })

const total = (value: string): OrderProductFinancialRow => money('netTotal', 'Total de la línea', value, {
  effect: 'TOTAL', emphasis: 'total', hint: 'Importe definitivo de esta línea. No incluye propina ni otras líneas: el total de la venta está en el resumen de pago.'
})

const base: OrderProductLine = {
  id: 'line',
  name: 'Bandeja 3 carnes',
  reference: 'SAB-000001',
  image: null,
  productId: 'sample-product',
  catalog: 'available',
  quantity: 1,
  unitPrice: '36000.00',
  originalUnitPrice: '36000.00',
  productTotal: '36000.00',
  productOriginalTotal: null,
  lineTotal: '36000.00',
  verified: true,
  choiceGroups: [],
  extras: [],
  adjustments: []
}

const noDiscount = discounts([
  money('discountAmount', 'Descuento propio de la línea', '0.00', { effect: 'SUBTRACT' }),
  money('globalDiscountAmount', 'Descuento global asignado', '0.00', { effect: 'SUBTRACT' }),
  money('commercialDiscountAmount', 'Descuento comercial de la línea', '0.00', { effect: 'SUBTRACT', emphasis: 'strong' })
], [{ label: 'Sin descuentos', tone: 'expired' }])

const simpleFinancials: OrderProductFinancials = {
  calculation: { steps: [{ key: 'subtotal', label: 'Subtotal de la línea (producto y complementos)', value: '36000.00', operator: '' }, { key: 'total', label: 'Total de la línea', value: '36000.00', operator: '=' }] },
  groups: [
    original([
      { key: 'quantity', label: 'Cantidad registrada', value: '1', unit: 'COUNT', effect: 'INFO', emphasis: 'muted' },
      money('unitPrice', 'Precio unitario registrado', '36000.00', { hint: 'Precio por unidad guardado al vender. No cambia si el catálogo se actualiza después.' }),
      money('extrasTotal', 'Complementos antes de descuentos', '0.00'),
      money('lineSubtotal', 'Subtotal bruto de la línea', '36000.00', { emphasis: 'strong' })
    ]),
    noDiscount,
    consolidation([money('productNet', 'Neto del producto', '36000.00'), money('extrasNet', 'Neto de complementos', '0.00'), total('36000.00')])
  ]
}

const percentDiscount: OrderProductFinancials = {
  calculation: { steps: [{ key: 'subtotal', label: 'Subtotal de la línea (producto y complementos)', value: '72000.00', operator: '' }, { key: 'discount', label: 'Descuentos aplicados', value: '3600.00', operator: '−' }, { key: 'total', label: 'Total de la línea', value: '68400.00', operator: '=' }] },
  groups: [
    original([money('unitPrice', 'Precio unitario registrado', '36000.00'), money('lineSubtotal', 'Subtotal bruto de la línea', '72000.00', { emphasis: 'strong' })]),
    discounts([
      money('discountAmount', 'Descuento propio de la línea', '3600.00', { effect: 'SUBTRACT' }),
      money('globalDiscountAmount', 'Descuento global asignado', '0.00', { effect: 'SUBTRACT' }),
      money('commercialDiscountAmount', 'Descuento comercial de la línea', '3600.00', { effect: 'SUBTRACT', emphasis: 'strong', hint: 'Suma del descuento propio y del global asignado: lo que la línea dejó de cobrar.' }),
      { key: 'discountPercent', label: 'Porcentaje sobre la base descontable', value: '5', unit: 'PERCENT', effect: 'SUBTRACT', emphasis: 'muted' }
    ], [{ label: 'Descuento de la línea', tone: 'success' }]),
    consolidation([money('productNet', 'Neto del producto', '68400.00'), total('68400.00')])
  ]
}

const globalDiscount: OrderProductFinancials = {
  calculation: { steps: [{ key: 'subtotal', label: 'Subtotal de la línea (producto y complementos)', value: '53000.00', operator: '' }, { key: 'discount', label: 'Descuentos aplicados', value: '5300.00', operator: '−' }, { key: 'total', label: 'Total de la línea', value: '47700.00', operator: '=' }] },
  groups: [
    original([
      money('unitPrice', 'Precio unitario registrado', '36000.00'),
      money('productGross', 'Producto antes de descuentos', '36000.00'),
      money('extrasTotal', 'Complementos antes de descuentos', '17000.00'),
      money('lineSubtotal', 'Subtotal bruto de la línea', '53000.00', { emphasis: 'strong' })
    ]),
    discounts([
      money('discountAmount', 'Descuento propio de la línea', '0.00', { effect: 'SUBTRACT' }),
      money('discountableSubtotal', 'Base del descuento global', '53000.00', { hint: 'Importe de la línea sobre el que se reparte el descuento global de la venta.' }),
      money('globalDiscountAmount', 'Descuento global asignado', '5300.00', { effect: 'SUBTRACT', hint: 'Porción del descuento de toda la venta que le tocó a esta línea.' }),
      money('commercialDiscountAmount', 'Descuento comercial de la línea', '5300.00', { effect: 'SUBTRACT', emphasis: 'strong' }),
      { key: 'discountPercent', label: 'Porcentaje sobre la base descontable', value: '10', unit: 'PERCENT', effect: 'SUBTRACT', emphasis: 'muted' }
    ], [{ label: 'Descuento global', tone: 'success' }]),
    {
      id: 'extras',
      title: 'Complementos y personalizaciones',
      icon: 'IconPlus',
      rows: [
        money('extra-a', '1× Hamburguesa 1', '15000.00', { effect: 'ADD', emphasis: 'strong' }),
        money('extra-a-gross', 'Importe original', '15000.00', { level: 1, emphasis: 'muted' }),
        money('extra-a-discount', 'Descuento del complemento', '0.00', { level: 1, effect: 'SUBTRACT', emphasis: 'muted' }),
        money('extra-b', '1× Hamburguesa 1', '2000.00', { effect: 'ADD', emphasis: 'strong', tag: { label: 'Importe registrado', tone: 'expired' } })
      ]
    },
    consolidation([money('productNet', 'Neto del producto', '30700.00'), money('extrasNet', 'Neto de complementos', '17000.00'), total('47700.00')])
  ]
}

const includedTax: OrderProductFinancials = {
  calculation: simpleFinancials.calculation,
  groups: [
    ...simpleFinancials.groups.slice(0, 2),
    {
      id: 'taxes',
      title: 'Impuestos',
      icon: 'IconInvoice',
      tags: [{ label: 'Impuesto incluido', tone: 'success' }],
      rows: [
        { key: 'tax-type', label: 'Impuesto', value: 'IVA', unit: 'TEXT', effect: 'INFO', emphasis: 'muted', alwaysVisible: true },
        { key: 'tax-rate', label: 'Tarifa aplicada', value: '19', unit: 'PERCENT', effect: 'INFO', emphasis: 'muted', alwaysVisible: true },
        money('tax-base', 'Base gravable', '30252.10', { emphasis: 'muted', alwaysVisible: true, hint: 'Importe sobre el que se calcula el impuesto.' }),
        money('tax-amount', 'Impuesto incluido en el precio', '5747.90', { emphasis: 'strong', alwaysVisible: true, hint: 'Ya está dentro del precio: no se suma otra vez al total.' })
      ]
    },
    simpleFinancials.groups[2]
  ]
}

const addedTax: OrderProductFinancials = {
  calculation: { steps: [{ key: 'subtotal', label: 'Subtotal de la línea (producto y complementos)', value: '36000.00', operator: '' }, { key: 'tax', label: 'Impuestos adicionales', value: '6840.00', operator: '+' }, { key: 'total', label: 'Total de la línea', value: '42840.00', operator: '=' }] },
  groups: [
    ...simpleFinancials.groups.slice(0, 2),
    {
      id: 'taxes',
      title: 'Impuestos',
      icon: 'IconInvoice',
      tags: [{ label: 'Impuesto adicional', tone: 'progress' }],
      rows: [
        { key: 'tax-type', label: 'Impuesto', value: 'IVA', unit: 'TEXT', effect: 'INFO', emphasis: 'muted', alwaysVisible: true },
        { key: 'tax-rate', label: 'Tarifa aplicada', value: '19', unit: 'PERCENT', effect: 'INFO', emphasis: 'muted', alwaysVisible: true },
        money('tax-base', 'Base gravable', '36000.00', { emphasis: 'muted', alwaysVisible: true }),
        money('tax-amount', 'Impuesto adicional', '6840.00', { emphasis: 'strong', effect: 'ADD', alwaysVisible: true, hint: 'Se cobra encima del precio y forma parte del total de la línea.' })
      ]
    },
    consolidation([money('productNet', 'Neto del producto', '36000.00'), money('taxAdded', 'Impuestos adicionales', '6840.00', { effect: 'ADD' }), total('42840.00')])
  ]
}

const multipleTaxes: OrderProductFinancials = {
  groups: [
    ...simpleFinancials.groups.slice(0, 2),
    {
      id: 'taxes',
      title: 'Impuestos',
      icon: 'IconInvoice',
      tags: [{ label: 'Impuesto incluido', tone: 'success' }],
      rows: [
        { key: 'tax-type', label: 'Impuesto', value: 'IVA', unit: 'TEXT', effect: 'INFO', emphasis: 'muted', alwaysVisible: true },
        money('tax-base', 'Base gravable', '30252.10', { emphasis: 'muted', alwaysVisible: true }),
        money('tax-amount', 'Impuesto incluido en el precio', '5747.90', { emphasis: 'strong', alwaysVisible: true })
      ]
    },
    {
      id: 'extras',
      title: 'Complementos y personalizaciones',
      icon: 'IconPlus',
      rows: [
        money('extra-bag', '1× Bolsa', '200.00', { effect: 'ADD', emphasis: 'strong' }),
        { key: 'extra-bag-tax-type', label: 'Impuesto', value: 'INC_BOLSA', unit: 'TEXT', effect: 'INFO', level: 1, emphasis: 'muted', alwaysVisible: true },
        money('extra-bag-tax-amount', 'Impuesto adicional', '50.00', { level: 1, effect: 'ADD', emphasis: 'strong', alwaysVisible: true })
      ]
    },
    consolidation([total('36250.00')])
  ]
}

const courtesyFinancials: OrderProductFinancials = {
  calculation: { steps: [{ key: 'subtotal', label: 'Subtotal de la línea (producto y complementos)', value: '0.00', operator: '' }, { key: 'total', label: 'Total de la línea', value: '0.00', operator: '=' }] },
  groups: [
    original([money('originalProductTotal', 'Valor original del producto', '36000.00'), money('productGross', 'Producto antes de descuentos', '0.00', { hint: 'Parte del producto principal que se cobra antes de descuentos. En una cortesía es cero.' }), money('lineSubtotal', 'Subtotal bruto de la línea', '0.00', { emphasis: 'strong' })]),
    discounts([money('courtesyAmount', 'Cortesía del producto', '36000.00', { hint: 'Valor del producto entregado sin costo.' }), money('commercialDiscountAmount', 'Descuento comercial de la línea', '0.00', { effect: 'SUBTRACT', emphasis: 'strong' })], [{ label: 'Cortesía', tone: 'submitted' }]),
    consolidation([total('0.00')])
  ]
}

const incomplete: OrderProductFinancials = {
  unreconciled: true,
  groups: [original([money('unitPrice', 'Precio unitario registrado', '36000.00')]), consolidation([total('35000.00')])]
}

/** Representative lines. The same fixtures feed the stories and the visual checks. */
export const orderProductFixtures = {
  simple: { ...base, financials: simpleFinancials },
  withoutImage: { ...base, id: 'no-image', image: null, financials: simpleFinancials },
  longName: { ...base, id: 'long', name: 'Hamburguesa artesanal de la casa con ingredientes especiales, salsa de la abuela y un nombre excesivamente largo para una tarjeta estrecha', reference: 'REF-EXTENSA-0000000000000001', financials: simpleFinancials },
  customized: {
    ...base,
    id: 'customized',
    name: 'Hamburguesa artesanal',
    quantity: 2,
    unitPrice: '35000.00',
    productTotal: '70000.00',
    lineTotal: '84000.00',
    note: 'Sin tomate, carne bien asada.',
    choiceGroups: [
      { id: 'bread', label: 'Tipo de pan', choices: [{ id: 'brioche', label: 'Brioche' }] },
      { id: 'sauces', label: 'Salsas', choices: [{ id: 'tomato', label: 'Tomate' }, { id: 'pepper', label: 'Pimentón' }, { id: 'onion', label: 'Cebolla' }, { id: 'garlic', label: 'Ajo preparado en casa' }] },
      { id: 'sides', label: 'Acompañamientos', choices: [{ id: 'fries', label: 'Papas a la francesa' }, { id: 'cheese', label: 'Queso fundido' }] }
    ]
  },
  withExtras: {
    ...base,
    id: 'extras',
    productTotal: '36000.00',
    lineTotal: '53000.00',
    choiceGroups: [{ id: 'sauces', label: 'Salsas', choices: [{ id: 'tomato', label: 'Tomate' }, { id: 'pepper', label: 'Pimentón' }] }],
    extras: [
      { id: 'burger-1', label: 'Hamburguesa 1', quantity: 1, unitPrice: '15000.00', gross: '15000.00', net: '15000.00', recorded: false, catalogProductId: 'sample-product' },
      { id: 'burger-2', label: 'Hamburguesa 1', quantity: 1, unitPrice: '2000.00', gross: '2000.00', net: '2000.00', recorded: true, catalogProductId: 'sample-product' }
    ],
    financials: globalDiscount
  },
  withDiscount: {
    ...base,
    id: 'discount',
    quantity: 2,
    unitPrice: '36000.00',
    productTotal: '68400.00',
    productOriginalTotal: '72000.00',
    lineTotal: '68400.00',
    adjustments: [{ key: 'commercialDiscountAmount', label: 'Descuento comercial de la línea', value: '3600.00', effect: 'SUBTRACT', percent: 5 }],
    financials: percentDiscount
  },
  withFixedGlobalDiscount: {
    ...base,
    id: 'global',
    productTotal: '30700.00',
    productOriginalTotal: '36000.00',
    lineTotal: '47700.00',
    extras: [{ id: 'e', label: 'Hamburguesa 1', quantity: 1, unitPrice: '17000.00', gross: '17000.00', net: '17000.00', recorded: false }],
    adjustments: [{ key: 'commercialDiscountAmount', label: 'Descuento comercial de la línea', value: '5300.00', effect: 'SUBTRACT', percent: 10 }],
    financials: globalDiscount
  },
  withIncludedTax: {
    ...base,
    id: 'included-tax',
    adjustments: [{ key: 'tax', label: 'IVA (incluido)', value: '5747.90', effect: 'INFO', rate: 19 }, { key: 'tax-base', label: 'Base gravable', value: '30252.10', effect: 'INFO' }],
    financials: includedTax
  },
  withAddedTax: {
    ...base,
    id: 'added-tax',
    lineTotal: '42840.00',
    adjustments: [{ key: 'tax', label: 'IVA', value: '6840.00', effect: 'ADD', rate: 19 }, { key: 'tax-base', label: 'Base gravable', value: '36000.00', effect: 'INFO' }],
    financials: addedTax
  },
  withMultipleTaxes: {
    ...base,
    id: 'multi-tax',
    lineTotal: '36250.00',
    extras: [{ id: 'bag', label: 'Bolsa', quantity: 1, unitPrice: '200.00', gross: '200.00', net: '200.00', recorded: false }],
    financials: multipleTaxes
  },
  removedFromCatalog: { ...base, id: 'removed', name: 'Producto descontinuado', catalog: 'removed', reference: null, productId: 'gone', financials: simpleFinancials },
  courtesy: { ...base, id: 'courtesy', courtesy: true, productTotal: '0.00', lineTotal: '0.00', productOriginalTotal: '36000.00', financials: courtesyFinancials },
  largeAmounts: {
    ...base,
    id: 'large',
    name: 'Pedido corporativo',
    quantity: 3500,
    unitPrice: '36000.00',
    productTotal: '126000000.00',
    lineTotal: '123456789.58',
    adjustments: [{ key: 'commercialDiscountAmount', label: 'Descuento comercial de la línea', value: '4543210.42', effect: 'SUBTRACT', percent: 3.48 }],
    financials: {
      calculation: { steps: [{ key: 'subtotal', label: 'Subtotal de la línea (producto y complementos)', value: '128000000.00', operator: '' }, { key: 'discount', label: 'Descuentos aplicados', value: '4543210.42', operator: '−' }, { key: 'total', label: 'Total de la línea', value: '123456789.58', operator: '=' }] },
      groups: [original([money('lineSubtotal', 'Subtotal bruto de la línea', '128000000.00', { emphasis: 'strong' })]), consolidation([total('123456789.58')])]
    }
  },
  unverified: { ...base, id: 'unverified', verified: false, lineTotal: null, productTotal: '36000.00' },
  missingData: { ...base, id: 'missing', name: 'Producto con datos incompletos', reference: null, unitPrice: null, originalUnitPrice: null, productTotal: null, lineTotal: null, verified: false, quantity: null },
  unreconciled: { ...base, id: 'unreconciled', lineTotal: '35000.00', financials: incomplete }
} satisfies Record<string, OrderProductLine>
