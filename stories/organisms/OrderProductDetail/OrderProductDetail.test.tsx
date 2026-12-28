import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { setNumberCurrency, setNumberLocale } from '../../../utils/numberLocale'
import { OrderProductDetail, OrderProductList } from './OrderProductDetail'
import { orderProductFixtures as fixtures } from './fixtures'
import type { OrderProductLine } from './types'

const base: OrderProductLine = {
  id: 'line-1',
  name: 'Bandeja 3 carnes',
  reference: 'SAB-000001',
  quantity: 1,
  unitPrice: '36000.00',
  originalUnitPrice: '36000.00',
  productTotal: '36000.00',
  lineTotal: '47700.00',
  verified: true,
  choiceGroups: [{ id: 'sauces', label: 'Salsas', choices: [{ id: 'a', label: 'Tomate' }, { id: 'b', label: 'Pimentón' }] }],
  extras: [
    { id: 'e1', label: 'Hamburguesa 1', quantity: 1, unitPrice: '15000.00', net: '15000.00', catalogProductId: 'p-1' },
    { id: 'e2', label: 'Hamburguesa 1', quantity: 1, unitPrice: '2000.00', gross: '2000.00', net: '2000.00', recorded: true }
  ],
  adjustments: [{ key: 'commercialDiscountAmount', label: 'Descuento comercial de la línea', value: '5300.00', effect: 'SUBTRACT' }],
  financials: fixtures.simple.financials
}

it('presenta identidad, importes, grupos y total sin árbol de conectores', () => {
  const { container } = render(<OrderProductDetail product={base} currency='COP' />)
  const article = within(screen.getByRole('article', { name: 'Bandeja 3 carnes' }))
  expect(article.getByText('Ref. SAB-000001')).toBeVisible()
  expect(article.getByText('Salsas')).toBeVisible()
  expect(article.getByText('Tomate').closest('ul')).toHaveTextContent('Tomate')
  expect(article.getByText('Neto de la línea').closest('div')).toHaveTextContent('47.700')
  expect(article.getByText('Descuento comercial de la línea').closest('div')).toHaveTextContent('5.300')
  expect(container.querySelector('[class*="TreeConnector"], [role="tree"]')).toBeNull()
  // Los importes no se fragmentan: cada uno vive en un único nodo.
  for (const money of Array.from(container.querySelectorAll('[class*="money"]'))) {
    expect(money.children.length).toBeLessThanOrEqual(1)
  }
})

it('distingue ausente, cero y neto no verificado sin inventar valores', () => {
  render(<OrderProductDetail product={{ ...base, verified: false, productTotal: '36000.00', lineTotal: null, adjustments: [], extras: [], choiceGroups: [], financials: undefined }} currency='COP' />)
  expect(screen.getByText('Bruto registrado')).toBeVisible()
  expect(screen.getByText(/Desglose neto no verificado/)).toBeVisible()
  expect(screen.queryByText('Neto de la línea')).not.toBeInTheDocument()
})

it('marca cortesía y producto fuera del catálogo, sin ofrecer el enlace', () => {
  const open = jest.fn()
  render(<OrderProductDetail product={{ ...base, courtesy: true, catalog: 'removed', productId: 'p-1' }} onOpenProduct={open} currency='COP' />)
  expect(screen.getByText('Cortesía')).toBeVisible()
  expect(screen.getByText('Fuera del catálogo')).toBeVisible()
  expect(screen.queryByRole('button', { name: /Ver producto original/ })).not.toBeInTheDocument()
})

it('delega la navegación en callbacks', () => {
  const openProduct = jest.fn()
  const openExtra = jest.fn()
  render(<OrderProductDetail product={{ ...base, productId: 'p-1', catalog: 'available' }} onOpenProduct={openProduct} onOpenExtra={openExtra} currency='COP' />)
  expect(screen.queryByText('Desactivado')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /Ver producto original/ }))
  expect(openProduct).toHaveBeenCalledWith('p-1', expect.objectContaining({ productId: 'p-1' }))
  fireEvent.click(screen.getAllByRole('button', { name: /Ver en catálogo/ })[0])
  expect(openExtra).toHaveBeenCalledWith('p-1', null, expect.objectContaining({ id: 'e1', label: 'Hamburguesa 1' }))
})

it('el desglose financiero es una única divulgación, cerrada salvo que se pida abierta', () => {
  const { rerender } = render(<OrderProductDetail product={base} currency='COP' variant='compact' />)
  expect(screen.getByRole('button', { name: 'Ver desglose financiero' })).toHaveAttribute('aria-expanded', 'false')
  rerender(<OrderProductDetail key='open' product={base} currency='COP' variant='detailed' defaultBreakdownOpen />)
  expect(screen.getByRole('button', { name: 'Ocultar desglose financiero' })).toHaveAttribute('aria-expanded', 'true')
})

it('lista varios productos y el estado vacío', () => {
  const { rerender } = render(<OrderProductList products={[base, { ...base, id: 'line-2', name: 'Jugo' }]} currency='COP' />)
  expect(screen.getAllByRole('article')).toHaveLength(2)
  rerender(<OrderProductList products={[]} currency='COP' />)
  expect(screen.getByText('Esta venta no tiene productos registrados.')).toBeVisible()
})

const openBreakdown = (product: OrderProductLine): ReturnType<typeof within> => {
  render(<OrderProductDetail product={product} currency='COP' defaultBreakdownOpen />)
  return within(screen.getByRole('article', { name: product.name }))
}

it('organiza el desglose por concepto y resalta el total definitivo de la línea', () => {
  const card = openBreakdown(fixtures.withExtras)
  for (const title of ['Valor original', 'Descuentos y beneficios', 'Complementos y personalizaciones', 'Consolidación de la línea']) {
    expect(card.getByRole('region', { name: title })).toBeVisible()
  }
  const total = card.getByRole('region', { name: 'Consolidación de la línea' }).querySelector('[data-total="true"]')
  expect(total).toHaveTextContent('Total de la línea')
  expect(total).toHaveTextContent('47.700')
  expect(card.getByText('Descuento global')).toBeVisible()
})

it('explica la composición del total con operadores accesibles y sin recalcular', () => {
  const card = openBreakdown(fixtures.withExtras)
  const steps = within(card.getByRole('region', { name: 'Cómo se obtuvo el total de la línea' })).getAllByRole('listitem')
  expect(steps).toHaveLength(3)
  expect(steps[1]).toHaveTextContent('Menos Descuentos aplicados')
  expect(steps[1]).toHaveTextContent('5.300')
  expect(steps[2]).toHaveTextContent('Igual a Total de la línea')
  expect(steps[2]).toHaveTextContent('47.700')
})

it('oculta los conceptos en cero de la vista principal pero los conserva en la auditoría completa', () => {
  const card = openBreakdown(fixtures.withExtras)
  expect(card.queryByText('Descuento propio de la línea')).not.toBeInTheDocument()
  fireEvent.click(card.getByRole('button', { name: /Mostrar conceptos sin importe/ }))
  expect(card.getByText('Descuento propio de la línea')).toBeVisible()
  expect(card.getByRole('button', { name: 'Ocultar conceptos sin importe' })).toHaveAttribute('aria-pressed', 'true')
})

it('el total de línea en cero (cortesía) queda visible sin pulsar "Mostrar conceptos sin importe"', () => {
  const card = openBreakdown({
    ...base,
    financials: {
      groups: [{
        id: 'consolidation',
        title: 'Total de la línea',
        icon: 'IconDollar',
        rows: [
          { key: 'courtesyAmount', label: 'Cortesía del producto', value: '0.00', unit: 'MONEY', effect: 'INFO' },
          { key: 'lineTotal', label: 'Total cobrado de la línea', value: '0.00', unit: 'MONEY', effect: 'TOTAL' },
          { key: 'lineNet', label: 'Neto resaltado de la línea', value: '0.00', unit: 'MONEY', effect: 'INFO', emphasis: 'total' }
        ]
      }]
    }
  })
  expect(card.getByText('Total cobrado de la línea').closest('div')).toHaveTextContent('0,00')
  expect(card.getByText('Neto resaltado de la línea')).toBeVisible()
  expect(card.queryByText('Cortesía del producto')).not.toBeInTheDocument()
  expect(card.getByRole('button', { name: 'Mostrar conceptos sin importe (1)' })).toBeVisible()
})

it('mantiene visibles los datos fiscales aunque el impuesto sea cero y distingue exento de ausente', () => {
  const exempt: OrderProductLine = {
    ...fixtures.simple,
    financials: {
      groups: [{
        id: 'taxes',
        title: 'Impuestos',
        icon: 'IconInvoice',
        tags: [{ label: 'Exento', tone: 'success' }],
        rows: [
          { key: 'tax-base', label: 'Base gravable', value: '36000.00', unit: 'MONEY', effect: 'INFO', alwaysVisible: true },
          { key: 'tax-amount', label: 'Impuesto adicional', value: '0.00', unit: 'MONEY', effect: 'INFO', alwaysVisible: true }
        ]
      }]
    }
  }
  const card = openBreakdown(exempt)
  expect(card.getByText('Exento')).toBeVisible()
  expect(card.getByText('Impuesto adicional')).toBeVisible()
  expect(card.queryByRole('button', { name: /conceptos sin importe/ })).not.toBeInTheDocument()
  // Sin snapshot fiscal no existe el grupo de impuestos: ausencia no es exención.
  expect(openBreakdown({ ...fixtures.simple, id: 'plain', name: 'Sin impuestos' }).queryByRole('region', { name: 'Impuestos' })).not.toBeInTheDocument()
})

it('un valor no registrado se muestra como tal y no como cero', () => {
  const card = openBreakdown({ ...fixtures.simple, financials: { groups: [{ id: 'original', title: 'Valor original', icon: 'IconBox', rows: [{ key: 'unitPrice', label: 'Precio unitario registrado', value: null, unit: 'MONEY', effect: 'INFO' }] }] } })
  expect(card.getByText('No registrado')).toBeVisible()
})

it('señala sin ocultar cuando los componentes registrados no suman el total', () => {
  const card = openBreakdown(fixtures.unreconciled)
  expect(card.getByText('Por revisar')).toBeVisible()
  expect(card.queryByRole('region', { name: 'Cómo se obtuvo el total de la línea' })).not.toBeInTheDocument()
  expect(card.getByText('Total de la línea')).toBeVisible()
})

it('explica los conceptos con ayuda accesible por teclado', () => {
  const card = openBreakdown(fixtures.simple)
  const help = card.getByRole('button', { name: 'Qué significa: Precio unitario registrado' })
  help.focus()
  expect(help).toHaveFocus()
})

describe('formato numérico de la tienda', () => {
  afterEach(() => {
    setNumberLocale('es-CO')
    setNumberCurrency('COP')
  })

  const taxed: OrderProductLine = {
    ...fixtures.withAddedTax,
    quantity: 3500,
    adjustments: [{ key: 'tax', label: 'IVA', value: '6840.00', effect: 'ADD', rate: 19.5 }, { key: 'd', label: 'Descuento', value: '1000.00', effect: 'SUBTRACT', percent: 3.48 }]
  }

  it('es-CO: puntos de miles, coma decimal y símbolo con espacio', () => {
    setNumberLocale('es-CO')
    render(<OrderProductDetail product={taxed} currency='COP' />)
    const card = within(screen.getByRole('article', { name: taxed.name }))
    expect(card.getByText(/3\.500\s×/)).toBeVisible()
    expect(card.getByText(/19,5\s%/)).toBeVisible()
    expect(card.getByText(/3,48/)).toBeVisible()
    expect(card.getByText('Neto de la línea').closest('div')).toHaveTextContent('$ 42.840')
  })

  it('en-US: comas de miles, punto decimal y símbolo pegado, sin tocar los importes', () => {
    setNumberLocale('en-US')
    render(<OrderProductDetail product={taxed} currency='COP' />)
    const card = within(screen.getByRole('article', { name: taxed.name }))
    expect(card.getByText(/3,500\s×/)).toBeVisible()
    expect(card.getByText(/19\.5\s%/)).toBeVisible()
    expect(card.getByText(/3\.48/)).toBeVisible()
    expect(card.getByText('Neto de la línea').closest('div')).toHaveTextContent('$42,840')
  })

  it('sin moneda explícita usa la configurada en el comercio', () => {
    setNumberCurrency('EUR')
    render(<OrderProductDetail product={fixtures.simple} />)
    expect(screen.getByRole('article', { name: fixtures.simple.name })).toHaveTextContent('€')
  })
})

it('muestra siempre los centavos, también en el precio unitario y los importes enteros', () => {
  setNumberLocale('es-CO')
  render(<OrderProductDetail product={fixtures.simple} currency='COP' defaultBreakdownOpen />)
  const card = within(screen.getByRole('article', { name: fixtures.simple.name }))
  expect(card.getByText(/1 ×/).closest('p')).toHaveTextContent('$ 36.000,00')
  expect(card.getByText('Neto de la línea', { selector: 'dt' }).closest('div')).toHaveTextContent('$ 36.000,00')
})

describe('props aditivas de contexto', () => {
  it('sin props nuevas mantiene la lista plana, sin aria-disabled ni zona de acciones', () => {
    const { container } = render(<OrderProductList products={[base]} currency='COP' />)
    const article = screen.getByRole('article', { name: 'Bandeja 3 carnes' })
    expect(article).not.toHaveAttribute('aria-disabled')
    expect(article).not.toHaveAttribute('aria-describedby')
    expect(screen.getByRole('region', { name: 'Complementos' })).toHaveAttribute('data-layout', 'list')
    expect(container.querySelector('ul.tree')).toBeNull()
    expect(container.querySelector('.actions')).toBeNull()
  })

  it("extrasLayout='tree' dibuja los complementos con TreeConnector", () => {
    const { container } = render(<OrderProductDetail product={base} extrasLayout='tree' currency='COP' />)
    const tree = container.querySelector('ul.tree')
    expect(tree).not.toBeNull()
    expect(tree?.querySelectorAll('li.item')).toHaveLength(2)
  })

  it('renderActions y isDisabled se aplican por línea y el motivo describe el artículo', () => {
    const renderActions = jest.fn((product: OrderProductLine, context: { describedBy?: string }) => <button type='button' aria-describedby={context.describedBy}>Acción {product.name}</button>)
    render(
      <OrderProductList
        products={[base, { ...base, id: 'line-2', name: 'Jugo' }]} currency='COP' renderActions={renderActions}
        isDisabled={product => product.id === 'line-2' ? { disabled: true, reason: 'Sin unidades disponibles.' } : { disabled: false }}
      />
    )
    const juice = screen.getByRole('article', { name: 'Jugo' })
    expect(juice).toHaveAttribute('aria-disabled', 'true')
    expect(juice).toHaveAccessibleDescription(/Sin unidades disponibles\./)
    expect(within(juice).getByText('Sin unidades disponibles.')).toBeVisible()
    expect(within(juice).getByText('Neto de la línea')).toBeVisible()
    expect(within(juice).getByRole('button', { name: 'Acción Jugo' })).toHaveAccessibleDescription(/Sin unidades disponibles\./)
    const tray = screen.getByRole('article', { name: 'Bandeja 3 carnes' })
    expect(tray).not.toHaveAttribute('aria-disabled')
    expect(within(tray).getByRole('button', { name: 'Acción Bandeja 3 carnes' })).not.toHaveAttribute('aria-describedby')
  })

  it('la descripción solo se muestra si se pide (una línea, texto completo en title)', () => {
    const line = { ...base, description: 'Doble carne con queso' }
    const { rerender } = render(<OrderProductDetail product={line} currency='COP' />)
    expect(screen.queryByText('Doble carne con queso')).not.toBeInTheDocument()
    rerender(<OrderProductDetail product={line} currency='COP' showDescription />)
    expect(screen.getByText('Doble carne con queso')).toHaveAttribute('title', 'Doble carne con queso')
  })

  it("actionsLayout='bar' marca la línea para la barra de controles; por defecto no", () => {
    const { rerender } = render(<OrderProductDetail product={base} currency='COP' actions={<button type='button'>Devolver</button>} />)
    expect(screen.getByRole('article', { name: 'Bandeja 3 carnes' })).not.toHaveAttribute('data-actions')
    rerender(<OrderProductDetail product={base} currency='COP' actionsLayout='bar' actions={<button type='button'>Devolver</button>} />)
    expect(screen.getByRole('article', { name: 'Bandeja 3 carnes' })).toHaveAttribute('data-actions', 'bar')
    expect(screen.getByRole('button', { name: 'Devolver' })).toBeVisible()
  })

  it('courtesyLabel=null oculta la etiqueta de cortesía sin tocar el importe', () => {
    const line = { ...base, courtesy: true, productTotal: '0.00', productOriginalTotal: '36000.00' }
    const { rerender } = render(<OrderProductDetail product={line} currency='COP' />)
    expect(screen.getByText('Cortesía')).toBeVisible()
    rerender(<OrderProductDetail product={line} currency='COP' courtesyLabel={null} courtesyNotice={null} />)
    expect(screen.queryByText('Cortesía')).not.toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Bandeja 3 carnes' })).toHaveAttribute('data-courtesy', 'true')
  })

  it('el motivo solo aparece si la línea está deshabilitada', () => {
    render(<OrderProductDetail product={base} disabledReason='No aplica' actions={<span>slot</span>} currency='COP' />)
    expect(screen.queryByText('No aplica')).not.toBeInTheDocument()
    expect(screen.getByText('slot')).toBeVisible()
  })
})

test('a product disabled after the sale is tagged and keeps its link', () => {
  const open = jest.fn()
  render(<OrderProductDetail product={{ ...base, catalog: 'available', catalogState: 0, productId: 'p-1' }} onOpenProduct={open} currency='COP' />)
  expect(screen.getByText('Desactivado')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /Ver producto original/ }))
  expect(open).toHaveBeenCalledWith('p-1', expect.objectContaining({ catalogState: 0 }))
})
