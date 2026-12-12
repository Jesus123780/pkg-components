import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'

import { numberFormat } from '../../../utils'
import { chargeAmount, lineFinance, lineTaxNote, perGuest, type SessionProductView, sessionFinance } from './finance'
import { TableSessionPanel, type SessionItemView, type SessionTaxesView, type TableSessionPanelProps } from './index'

jest.mock('../../molecules/Side', () => ({ LateralModal: ({ open, children }: { open: boolean, children: React.ReactNode }) => open ? <div>{children}</div> : null }))
jest.mock('../../atoms/Icon', () => ({ Icon: () => null }))
jest.mock('../../atoms/CopyToClipboard', () => ({ CopyToClipboard: ({ label, text }: { label: string, text: string }) => <button type='button' aria-label={label} data-text={text} /> }))
jest.mock('../../atoms/Barcode', () => ({ Barcode: ({ value }: { value: string }) => <svg data-testid='barcode' data-value={value} /> }))

const item = (overrides: Partial<SessionItemView> = {}): SessionItemView => ({
  itemId: 'i1',
  orderNumber: 1,
  pId: 'p1',
  productName: 'Combo Hamburguesa',
  quantity: 2,
  unitPrice: '900.00',
  lineTotal: '1900.00',
  extras: [{ exPid: 'e1', name: 'Queso', quantity: 1, unitPrice: '100.00' }],
  comment: 'Sin cebolla',
  status: 'ACTIVE',
  addedAt: '2026-11-30T10:00:00.000Z',
  productCategory: 'General',
  product: {
    pId: 'p1',
    pName: 'Combo Hamburguesa',
    pCode: 'GEN-000004',
    ProBarCode: '2051361917078',
    ProImage: 'combo.png',
    ProPrice: 900,
    ProDescuento: 1000,
    ProDescription: 'Doble carne',
    ProOutstanding: 1,
    pState: 1,
    getOneTags: { nameTag: 'Comida' }
  },
  ...overrides
})

/** Product as the API still sends it, with the legacy catalog `vat` (structural extra field). */
const legacyProduct = { ...item().product, pId: 'p1', vat: 19 }
const legacyVat: SessionProductView = legacyProduct

const props = (items: SessionItemView[], overrides: Partial<TableSessionPanelProps> = {}): TableSessionPanelProps => ({
  open: true,
  onClose: jest.fn(),
  table: { tableId: 't1', tableName: 'Mesa 1', tableState: 1, status: 'OCCUPIED', session: null },
  session: {
    sessionId: 's1',
    status: 'OPEN',
    guests: 2,
    version: 1,
    openedAt: '2026-11-30T10:00:00.000Z',
    openedBy: 'u1',
    orderCount: 1,
    itemCount: items.length,
    consumedTotal: '1900.00',
    paidTotal: '400.00',
    pendingTotal: '1500.00',
    items
  },
  freeTables: [{ tableId: 't2', tableName: 'Mesa 2' }],
  can: { open: true, update: true, cancel: true, approve: true, charge: true },
  onOpenSession: jest.fn(),
  onAddProducts: jest.fn(),
  onRequestBill: jest.fn(),
  onReopen: jest.fn(),
  onCharge: jest.fn(),
  onTransfer: jest.fn(),
  onCancel: jest.fn(),
  onVoidItem: jest.fn(),
  onUpdateGuests: jest.fn(),
  onPrintBill: jest.fn(),
  productHref: pId => `/products/edit?pId=${pId}`,
  ...overrides
})

describe('finanzas de la cuenta', () => {
  it('desglosa una línea: base, adicionales y descuento sobre el precio anterior; no calcula impuestos', () => {
    const finance = lineFinance(item({ product: legacyVat }))
    expect(finance).toMatchObject({ base: 1800, extras: 100, total: 1900, savings: 200, discountPercent: 10, before: 1000, catalogPrice: null })
    // The legacy catalog `vat` is ignored: taxes come from the engine (SessionTaxesView).
    expect(finance).not.toHaveProperty('vat')
    expect(finance).not.toHaveProperty('vatRate')
    expect(sessionFinance([item()])).not.toHaveProperty('vat')
  })

  it('nota de impuesto por línea y monto a cobrar', () => {
    expect(lineTaxNote({ code: 'IVA_19', label: 'IVA 19%', rate: 19, included: true, base: 10000, amount: 1900 })).toBe('IVA 19% incl.')
    expect(lineTaxNote({ code: 'INC_8', label: 'INC 8%', rate: 8, included: false, base: 10000, amount: 800 })).toBe('+ INC 8%')
    expect(lineTaxNote({ code: 'NO_GRAVADO', label: 'No gravado', rate: 0, included: false, base: 10000, amount: 0 })).toBeNull()
    expect(lineTaxNote(null)).toBeNull()
    // Línea de $0 (cortesía): con tarifa pero sin impuesto, no muestra "INC 8% incl.".
    expect(lineTaxNote({ code: 'INC_8', label: 'INC 8%', rate: 8, included: true, base: 0, amount: 0 })).toBeNull()
    expect(chargeAmount('1500.00')).toBe(1500)
    expect(chargeAmount('1500.00', { lines: {}, totals: { included: 303.36, added: 0, byCode: [] }, chargeTotal: 1500 })).toBe(1500)
    expect(chargeAmount('1500.00', { lines: {}, totals: { included: 0, added: 72, byCode: [] }, chargeTotal: 1572 })).toBe(1572)
  })

  it('el descuento del catálogo solo explica el precio cobrado si el catálogo sigue vendiendo a ese precio', () => {
    const product = item().product
    // Discount created after adding the line: snapshot 10.000, today 8.000 (before 12.000).
    expect(lineFinance(item({ unitPrice: '10000.00', product: { ...product, pId: 'p1', ProPrice: 8000, ProDescuento: 12000 } }))).toMatchObject({ savings: 0, discountPercent: null, before: null, catalogPrice: 8000 })
    // Catalog went up after adding the line.
    expect(lineFinance(item({ product: { ...product, pId: 'p1', ProPrice: 1000, ProDescuento: 1200 } }))).toMatchObject({ savings: 0, discountPercent: null, before: null, catalogPrice: 1000 })
    // Free line: nothing saved even if the catalog shows a previous price.
    expect(lineFinance(item({ unitPrice: '0.00', product: { ...product, pId: 'p1', ProPrice: 0, ProDescuento: 1000 } }))).toMatchObject({ savings: 0, discountPercent: null, before: null })
  })

  it('sin precio anterior mayor no hay descuento; sin producto no hay cambio de catálogo', () => {
    expect(lineFinance(item({ product: null }))).toMatchObject({ savings: 0, discountPercent: null, catalogPrice: null })
  })

  it('suma solo líneas activas y cuenta anuladas, notas, inactivos, sin datos y diferencia a precio de hoy', () => {
    const plain = { comment: null, extras: [], quantity: 1, lineTotal: '900.00' }
    const finance = sessionFinance([
      item({ product: { ...item().product, pId: 'p1', ProPrice: 950 } }),
      item({ itemId: 'i2', status: 'VOID', lineTotal: '500.00' }),
      item({ itemId: 'i3', ...plain, product: { pId: 'p3', pState: 0 } }),
      item({ itemId: 'i4', ...plain, product: null }),
      item({ itemId: 'i5', ...plain, product: undefined })
    ])
    expect(finance).toMatchObject({ products: 4500, extras: 100, savings: 0, lines: 4, units: 5, comments: 1, voidedLines: 1, voidedAmount: 500, repriceDelta: 100, inactive: 1, missing: 1, catalogAvailable: true })
  })

  it('el ahorro ya está dentro del precio de productos (no se resta)', () => {
    expect(sessionFinance([item()])).toMatchObject({ products: 1800, extras: 100, savings: 200 })
  })

  it('reparte el pendiente por comensal redondeando hacia arriba', () => {
    expect(perGuest('100.00', 3)).toBe(33.34)
    expect(perGuest('100.00', 0)).toBeNull()
  })
})

describe('TableSessionPanel — contexto del producto y cobro', () => {
  it('muestra la línea como en el catálogo: tags, categoría, descripción, código, SKU, adicionales, nota y enlace', () => {
    render(<TableSessionPanel {...props([item()])} />)
    const line = screen.getByTestId('session-line')
    for (const text of ['Combo Hamburguesa', '★ Destacado', 'Comida', 'General', 'Doble carne', '2051361917078', 'SKU GEN-000004', '+ 1 Queso', '“Sin cebolla”']) {
      expect(within(line).getByText(text, { exact: false })).toBeTruthy()
    }
    expect(within(line).getByText(/-10% \(antes/)).toBeTruthy()
    expect(within(line).getByText(/Ahorra/)).toBeTruthy()
    expect(within(line).queryByText(/Hoy en catálogo/)).toBeNull()
    expect(within(line).getByRole('link', { name: 'Ver Combo Hamburguesa en el catálogo' }).getAttribute('href')).toBe('/products/edit?pId=p1')
    expect(within(line).getByRole('button', { name: 'Copiar código de barras' })).toBeTruthy()
  })

  it('con el catálogo cambiado muestra el precio de hoy y no un descuento que no se aplicó', () => {
    render(<TableSessionPanel {...props([item({ product: { ...item().product, pId: 'p1', ProPrice: 950 } })])} />)
    const line = screen.getByTestId('session-line')
    expect(within(line).getByText(/Hoy en catálogo/)).toBeTruthy()
    expect(within(line).queryByText(/antes/)).toBeNull()
    expect(within(line).queryByText(/Ahorra/)).toBeNull()
  })

  it('marca inactivo o sin datos de catálogo según el caso (undefined no marca nada)', () => {
    render(<TableSessionPanel {...props([item({ product: null }), item({ itemId: 'i2', product: { pId: 'p2', pState: 0 } }), item({ itemId: 'i3', product: undefined })])} />)
    const [missing, inactive, legacy] = screen.getAllByTestId('session-line')
    expect(within(missing).getByText('Sin datos de catálogo')).toBeTruthy()
    expect(within(missing).queryByText('Inactivo en catálogo')).toBeNull()
    expect(within(inactive).getByText('Inactivo en catálogo')).toBeTruthy()
    expect(within(inactive).queryByText('Sin datos de catálogo')).toBeNull()
    expect(legacy.textContent).not.toMatch(/catálogo/)
    expect(screen.getByText(/1 producto inactivo en el catálogo/)).toBeTruthy()
    expect(screen.getByText(/1 producto sin datos del catálogo/)).toBeTruthy()
    expect(screen.queryByText(/ya no est/)).toBeNull()
  })

  it('el resumen para cobrar trae ahorro informativo, pagado, pendiente y valor por persona', () => {
    render(<TableSessionPanel {...props([item()])} />)
    expect(screen.getByText('Resumen para cobrar')).toBeTruthy()
    expect(screen.queryByText('Descuentos aplicados')).toBeNull()
    const summaryRows = screen.getByText('Ahorro del cliente (incluido)').closest('dl') as HTMLElement
    const terms = within(summaryRows).getAllByRole('term').map(term => term.textContent)
    // Informative row after Consumido (outside the sum) with the amount, no minus sign.
    expect(terms.indexOf('Ahorro del cliente (incluido)')).toBe(terms.indexOf('Consumido') + 1)
    expect(screen.getByText('Ahorro del cliente (incluido)').nextElementSibling?.textContent).toBe(String(numberFormat(200)))
    expect(screen.getByText('Por cobrar')).toBeTruthy()
    expect(screen.getByText('Por persona (2)')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copiar cuenta' })).toBeTruthy()
  })

  it('sin la prop taxes no muestra impuestos (ni el vat legacy del catálogo)', () => {
    render(<TableSessionPanel {...props([item({ product: legacyVat })])} />)
    expect(screen.queryByText(/IVA/)).toBeNull()
    expect(screen.queryByText(/Impuestos/)).toBeNull()
    expect(screen.getByRole('button', { name: /Cobrar/ }).textContent).toContain(String(numberFormat(1500)))
  })

  it('con taxes muestra la etiqueta por línea, el desglose por tarifa y cobra el pendiente más los excluidos', () => {
    const iva = { code: 'IVA_19', label: 'IVA 19%', rate: 19, included: true, base: 1596.64, amount: 303.36 }
    const inc = { code: 'INC_8', label: 'INC 8%', rate: 8, included: false, base: 900, amount: 72 }
    const taxes: SessionTaxesView = { lines: { i1: iva, i2: inc }, totals: { included: 303.36, added: 72, byCode: [iva, inc] }, chargeTotal: 1572 }
    render(<TableSessionPanel {...props([item(), item({ itemId: 'i2', lineTotal: '900.00', quantity: 1, extras: [] })], { taxes })} />)
    const [first, second] = screen.getAllByTestId('session-line')
    expect(within(first).getByText(/IVA 19% incl\./)).toBeTruthy()
    expect(within(second).getByText(/\+ INC 8%/)).toBeTruthy()
    expect(screen.getByText('Impuestos incluidos').nextElementSibling?.textContent).toBe(String(numberFormat(303.36)))
    expect(screen.getByText('+ Impuestos').nextElementSibling?.textContent).toBe(`+${String(numberFormat(72))}`)
    expect(screen.getAllByTestId('session-tax-row').map(row => row.querySelector('dt')?.textContent)).toEqual([
      `IVA 19% (base ${String(numberFormat(1596.64))})`,
      `INC 8% (base ${String(numberFormat(900))})`
    ])
    expect(screen.getByText('Por cobrar').nextElementSibling?.textContent).toBe(String(numberFormat(1572)))
    expect(screen.getByRole('button', { name: /Cobrar/ }).textContent).toContain(String(numberFormat(1572)))
  })

  it('busca en la cuenta por código o nota', () => {
    const items = ['a', 'b', 'c', 'd'].map((id, index) => item({ itemId: id, productName: `Producto ${id}`, comment: index === 2 ? 'para llevar' : null, product: { pId: id, ProBarCode: `77${index}` } }))
    render(<TableSessionPanel {...props(items)} />)
    const search = screen.getByPlaceholderText('Buscar producto, código, SKU o nota')
    fireEvent.change(search, { target: { value: 'llevar' } })
    expect(screen.getAllByTestId('session-line')).toHaveLength(1)
    fireEvent.change(search, { target: { value: '773' } })
    expect(screen.getByTestId('session-line').textContent).toContain('Producto d')
    fireEvent.change(search, { target: { value: 'zzz' } })
    expect(screen.getByText('Ningún producto coincide con la búsqueda.')).toBeTruthy()
  })

  it('atajos: A agrega, C cobra, P precuenta, T abre trasladar; se ignoran escribiendo', () => {
    const p = props([item()])
    render(<TableSessionPanel {...p} />)
    fireEvent.keyDown(window, { key: 'a' })
    fireEvent.keyDown(window, { key: 'C' })
    fireEvent.keyDown(window, { key: 'p' })
    expect(p.onAddProducts).toHaveBeenCalledTimes(1)
    expect(p.onCharge).toHaveBeenCalledTimes(1)
    expect(p.onPrintBill).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(window, { key: 't' })
    const target = screen.getByLabelText('Mesa destino')
    fireEvent.keyDown(target, { key: 'a' })
    expect(p.onAddProducts).toHaveBeenCalledTimes(1)
  })

  it('los atajos no actúan sin permiso', () => {
    const p = props([item()], { can: { open: false, update: false, cancel: false, approve: false, charge: false } })
    render(<TableSessionPanel {...p} />)
    fireEvent.keyDown(window, { key: 'a' })
    fireEvent.keyDown(window, { key: 'c' })
    expect(p.onAddProducts).not.toHaveBeenCalled()
    expect(p.onCharge).not.toHaveBeenCalled()
  })

  it('la cuenta copiada omite comensales vacíos e incluye opcionales', () => {
    const optionals = [{ OptionalProName: 'Salsa', ExtProductFoodsSubOptionalAll: [{ OptionalSubProName: 'BBQ', check: true }] }]
    const p = props([item({ optionals })])
    render(<TableSessionPanel {...p} session={p.session === null ? null : { ...p.session, guests: null }} />)
    const text = screen.getByRole('button', { name: 'Copiar cuenta' }).getAttribute('data-text') ?? ''
    expect(text.split('\n')[0]).toBe('Mesa 1')
    expect(text).not.toContain('comensales')
    expect(text).toContain('  Salsa: BBQ')
  })

  it('con filtro activo el buscador sigue visible aunque queden 3 líneas o menos, y / lo enfoca', () => {
    const items = ['a', 'b', 'c', 'd'].map(id => item({ itemId: id, productName: `Producto ${id}`, comment: null, product: { pId: id } }))
    const p = props(items)
    const { rerender } = render(<TableSessionPanel {...p} />)
    fireEvent.change(screen.getByPlaceholderText('Buscar producto, código, SKU o nota'), { target: { value: 'zzz' } })
    rerender(<TableSessionPanel {...props(items.slice(0, 3))} />)
    const search = screen.getByPlaceholderText('Buscar producto, código, SKU o nota')
    expect(screen.queryAllByTestId('session-line')).toHaveLength(0)
    ;(document.activeElement as HTMLElement | null)?.blur()
    fireEvent.keyDown(window, { key: '/' })
    expect(document.activeElement).toBe(search)
    fireEvent.change(search, { target: { value: '' } })
    expect(screen.getAllByTestId('session-line')).toHaveLength(3)
    expect(screen.queryByPlaceholderText('Buscar producto, código, SKU o nota')).toBeNull()
  })

  it('el total de cada pedido no cambia al buscar', () => {
    const items = [
      item({ itemId: 'a', productName: 'Producto a', comment: null }),
      item({ itemId: 'b', productName: 'Producto b', comment: 'para llevar', lineTotal: '500.00' }),
      item({ itemId: 'v', productName: 'Producto v', comment: null, status: 'VOID', lineTotal: '300.00' }),
      item({ itemId: 'c', orderNumber: 2, productName: 'Producto c', comment: null })
    ]
    render(<TableSessionPanel {...props(items)} />)
    const header = (): string => screen.getByRole('heading', { name: 'Pedido #1' }).parentElement?.textContent ?? ''
    expect(header()).toContain(String(numberFormat(2400)))
    fireEvent.change(screen.getByPlaceholderText('Buscar producto, código, SKU o nota'), { target: { value: 'llevar' } })
    expect(screen.getAllByTestId('session-line')).toHaveLength(1)
    expect(header()).toContain(String(numberFormat(2400)))
  })

  it('los atajos se ignoran escribiendo en un campo, con una confirmación abierta, al mantener la tecla o componiendo', () => {
    const items = ['a', 'b', 'c', 'd'].map(id => item({ itemId: id, productName: `Producto ${id}`, comment: null, product: { pId: id } }))
    const p = props(items)
    render(<TableSessionPanel {...p} />)
    const search = screen.getByPlaceholderText('Buscar producto, código, SKU o nota')
    fireEvent.keyDown(search, { key: 'a' })
    fireEvent.keyDown(search, { key: 'c' })
    fireEvent.keyDown(window, { key: 'a', repeat: true })
    fireEvent.keyDown(window, { key: 'c', isComposing: true })
    expect(p.onAddProducts).not.toHaveBeenCalled()
    expect(p.onCharge).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Anular Producto a' }))
    expect(screen.getByPlaceholderText('Motivo de la anulación')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'a' })
    fireEvent.keyDown(window, { key: 'c' })
    expect(p.onAddProducts).not.toHaveBeenCalled()
    expect(p.onCharge).not.toHaveBeenCalled()
  })

  it('la leyenda de atajos muestra solo las teclas que funcionan ahora', () => {
    const { unmount } = render(<TableSessionPanel {...props([item()])} />)
    const legend = screen.getByLabelText('Atajos de teclado').textContent ?? ''
    for (const text of ['agregar', 'cobrar', 'precuenta', 'pedir cuenta', 'trasladar']) { expect(legend).toContain(text) }
    expect(legend).not.toContain('buscar')
    unmount()
    render(<TableSessionPanel {...props([item()], { can: { open: false, update: false, cancel: false, approve: false, charge: false } })} />)
    const limited = screen.getByLabelText('Atajos de teclado').textContent ?? ''
    expect(limited).toContain('precuenta')
    for (const text of ['agregar', 'cobrar', 'pedir cuenta', 'trasladar']) { expect(limited).not.toContain(text) }
  })

  it('sin datos de catálogo en ninguna línea (p. ej. rol sin permiso) no marca "Sin datos"', () => {
    const items = [item({ product: null }), item({ itemId: 'i2', product: null }), item({ itemId: 'i3', status: 'VOID' })]
    expect(sessionFinance(items)).toMatchObject({ missing: 0, catalogAvailable: false })
    render(<TableSessionPanel {...props(items)} />)
    expect(screen.queryByText('Sin datos de catálogo')).toBeNull()
    expect(screen.queryByText(/sin datos del catálogo/)).toBeNull()
  })

  it('con alguna línea con datos de catálogo marca solo la que viene sin datos', () => {
    render(<TableSessionPanel {...props([item(), item({ itemId: 'i2', product: null })])} />)
    const [withData, without] = screen.getAllByTestId('session-line')
    expect(within(withData).queryByText('Sin datos de catálogo')).toBeNull()
    expect(within(without).getByText('Sin datos de catálogo')).toBeTruthy()
    expect(screen.getByText(/1 producto sin datos del catálogo/)).toBeTruthy()
  })

  it('U no abre unir mesas sin onJoinTables o sin candidatas, ni aparece en la leyenda', () => {
    const candidates = [{ tableId: 't3', tableName: 'Mesa 3', occupied: false }]
    for (const overrides of [{ joinCandidates: candidates }, { joinCandidates: [], onJoinTables: jest.fn() }]) {
      const p = props([item()], overrides)
      const { unmount } = render(<TableSessionPanel {...p} />)
      expect(screen.getByLabelText('Atajos de teclado').textContent).not.toContain('unir')
      fireEvent.keyDown(window, { key: 'u' })
      // No confirmation was opened: the next shortcut still acts.
      fireEvent.keyDown(window, { key: 'a' })
      expect(p.onAddProducts).toHaveBeenCalledTimes(1)
      expect(screen.queryByText('Mesas a unir a esta cuenta')).toBeNull()
      unmount()
    }
    const p = props([item()], { joinCandidates: candidates, onJoinTables: jest.fn() })
    render(<TableSessionPanel {...p} />)
    expect(screen.getByLabelText('Atajos de teclado').textContent).toContain('unir')
    fireEvent.keyDown(window, { key: 'u' })
    expect(screen.getByText('Mesas a unir a esta cuenta')).toBeTruthy()
  })
})
