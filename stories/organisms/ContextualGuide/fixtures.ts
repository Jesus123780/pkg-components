import type { GuideAction, GuideInsight, GuideJourney, GuideShortcut, GuideTip } from './index'

export const guideJourneys: GuideJourney[] = [
  {
    id: 'order',
    title: 'Con orden de compra',
    badge: 'Más control',
    description: 'Pides primero y controlas lo que llega.',
    steps: [
      { id: 'orders', label: 'Orden', icon: 'IconPurchaseOrder', href: '#orders', hint: 'Lo que le pides al proveedor' },
      { id: 'receipts', label: 'Recepción', icon: 'IconGoodsReceipt', href: '#receipts', hint: 'La mercancía que entró' },
      { id: 'invoices', label: 'Factura', icon: 'IconSupplierBill', href: '#invoices', hint: 'Lo que te cobra el proveedor' },
      { id: 'payables', label: 'Pago', icon: 'IconSupplierPayment', href: '#payables', hint: 'Lo que le pagas' }
    ]
  },
  {
    id: 'direct',
    title: 'Compra directa',
    badge: 'Atajo',
    variant: 'shortcut',
    description: 'Llegó con su factura y no hubo pedido.',
    steps: [
      { id: 'orders', label: 'Sin orden', icon: 'IconPurchaseOrder', skipped: true },
      { id: 'receipts', label: 'Se recibe con la factura', icon: 'IconGoodsReceipt', skipped: true },
      { id: 'invoices', label: 'Factura', icon: 'IconSupplierBill', href: '#invoices' },
      { id: 'payables', label: 'Pago', icon: 'IconSupplierPayment', href: '#payables' }
    ]
  }
]

export const guideInsights: GuideInsight[] = [
  { id: 'when', icon: 'IconCalendarCheck', title: '¿Cuándo registro una factura?', summary: 'Cuando el proveedor te la entrega.', detail: 'Puedes facturar mercancía que ya recibiste o registrar una compra directa.' },
  { id: 'stock', icon: 'IconStockMovement', title: '¿Qué pasa con mi inventario?', summary: 'Solo la compra directa suma unidades.', detail: 'Facturar lo ya recibido no vuelve a sumarlo.' },
  { id: 'money', icon: 'IconLedger', title: '¿Cómo afecta mis cuentas?', summary: 'Nace lo que le debes al proveedor.', detail: 'El costo se ajusta al valor facturado y el IVA descontable queda aparte.' }
]

export const guideActions: GuideAction[] = [
  { id: 'register', label: 'Registrar una factura', description: 'De mercancía recibida o compra directa', icon: 'IconSupplierBill', onClick: () => undefined, primary: true },
  { id: 'pay', label: 'Pagar facturas', description: 'Revisa lo que vence pronto', icon: 'IconSupplierPayment', href: '#payables' }
]

export const guideShortcuts: GuideShortcut[] = [
  { id: 'suppliers', label: 'Proveedores', icon: 'IconSupplier', href: '#suppliers' },
  { id: 'valuation', label: 'Valoración', icon: 'IconStockValuation', href: '#valuation' },
  { id: 'recipes', label: 'Recetas', icon: 'IconRecipe' }
]

export const guideTips: GuideTip[] = [
  { id: 'credit', title: 'Te hicieron un descuento', detail: 'Registra una nota crédito sobre la factura.' }
]
