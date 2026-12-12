import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { setNumberLocale } from '../../../utils/numberLocale'
import { orderProductFixtures as fixtures } from '../OrderProductDetail/fixtures'
import type { OrderProductLine } from '../OrderProductDetail'
import { RefundProductList, clampRefundQuantity, resolveRefundBlock } from './RefundProductList'
import type { RefundLineState, RefundProductListProps } from './types'

const burger: OrderProductLine = { ...fixtures.withExtras, id: 'sc-1', name: 'Hamburguesa' }
const juice: OrderProductLine = { ...fixtures.simple, id: 'sc-2', name: 'Jugo' }

const state = (id: string, overrides: Partial<RefundLineState> = {}): RefundLineState => ({
  shoppingCartId: id, soldQuantity: 3, returnedQuantity: 0, pendingQuantity: 0, remainingQuantity: 3, ...overrides
})

const setup = (overrides: Partial<RefundProductListProps> = {}): { onChangeQuantity: jest.Mock } => {
  const onChangeQuantity = jest.fn()
  render(
    <RefundProductList
      products={[burger]}
      lines={{ 'sc-1': state('sc-1') }}
      selection={{}}
      mode='SELECTED'
      currency='COP'
      onChangeQuantity={onChangeQuantity}
      {...overrides}
    />
  )
  return { onChangeQuantity }
}

afterEach(() => { setNumberLocale('es-CO') })

// jsdom no implementa scrollIntoView (lo usa la lista del selector).
Element.prototype.scrollIntoView = jest.fn()

const QTY = 'Cantidad a devolver de Hamburguesa'
const destino = (name = 'Destino de Hamburguesa'): HTMLElement => screen.getByRole('combobox', { name })
/** Abre la lista del selector de destino y devuelve la opción pedida. */
const option = async (label: string, name?: string): Promise<HTMLElement> => {
  fireEvent.focus(destino(name))
  return await screen.findByRole('option', { name: label })
}

it('acota la cantidad al máximo disponible y a enteros no negativos', () => {
  expect(clampRefundQuantity(9, 2)).toBe(2)
  expect(clampRefundQuantity(-1, 2)).toBe(0)
  expect(clampRefundQuantity(1.7, 2)).toBe(1)
  expect(clampRefundQuantity(Number.NaN, 2)).toBe(0)
})

it('el selector nunca emite más que lo disponible, aun con una selección previa mayor', () => {
  const { onChangeQuantity } = setup({ lines: { 'sc-1': state('sc-1', { remainingQuantity: 2 }) }, selection: { 'sc-1': 5 } })
  fireEvent.click(screen.getByRole('button', { name: `Disminuir ${QTY}` }))
  expect(onChangeQuantity).toHaveBeenLastCalledWith('sc-1', 2)
  fireEvent.click(screen.getByRole('button', { name: QTY }))
  const input = screen.getByRole('textbox', { name: QTY })
  fireEvent.change(input, { target: { value: '9' } })
  expect(input).toHaveValue('2')
  fireEvent.change(input, { target: { value: '2231' } })
  expect(input).toHaveValue('2')
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(onChangeQuantity).toHaveBeenLastCalledWith('sc-1', 2)
})

it('incrementa desde la selección actual y anuncia el máximo en la descripción del grupo', () => {
  const { onChangeQuantity } = setup({ selection: { 'sc-1': 1 } })
  fireEvent.click(screen.getByRole('button', { name: 'Aumentar Cantidad a devolver de Hamburguesa' }))
  expect(onChangeQuantity).toHaveBeenCalledWith('sc-1', 2)
  expect(screen.getByRole('group', { name: 'Devolución de Hamburguesa' })).toHaveAccessibleDescription(/3 de 3 disponibles/)
})

it('destaca la disponibilidad y deja devueltas, pendientes e importe elegible como detalle, todo en la descripción del grupo', () => {
  setup({ lines: { 'sc-1': state('sc-1', { soldQuantity: 5, returnedQuantity: 1, pendingQuantity: 2, remainingQuantity: 2, refundableMinor: '1234550' }) } })
  const availability = screen.getByText('2 de 5 disponibles')
  expect(availability.tagName).toBe('P')
  const details = within(screen.getByText('1 devuelta').closest('ul') as HTMLElement).getAllByRole('listitem').map(item => item.textContent)
  expect(details).toEqual(['1 devuelta', '2 pendientes', expect.stringMatching(/^Reembolsable\s*\$\s12\.345,50$/)])
  const group = screen.getByRole('group', { name: 'Devolución de Hamburguesa' })
  expect(group).toHaveAccessibleDescription(/2 de 5 disponibles/)
  expect(group).toHaveAccessibleDescription(/1 devuelta/)
  expect(group).toHaveAccessibleDescription(/2 pendientes/)
  expect(group).toHaveAccessibleDescription(/Reembolsable\s*\$\s12\.345,50/)
})

it('sin devoluciones previas, pendientes ni importe no dibuja etiquetas de detalle', () => {
  setup()
  expect(screen.getByText('3 de 3 disponibles')).toBeVisible()
  expect(screen.queryByText(/devuelta|pendiente|Reembolsable/)).not.toBeInTheDocument()
})

it('una línea con cantidad elegida se marca como seleccionada y el selector muestra cuántas se devuelven', () => {
  setup({ selection: { 'sc-1': 2 } })
  const article = screen.getByRole('article', { name: 'Hamburguesa' })
  expect(article.querySelector('[data-selected="true"]')).not.toBeNull()
  expect(screen.getByRole('button', { name: QTY })).toHaveTextContent('2')
})

it('sin cantidad o bloqueada no se marca seleccionada; en FULL_REMAINING sí y sin selector', () => {
  setup({ selection: { 'sc-1': 0 } })
  expect(document.querySelector('[data-selected]')).toBeNull()
  document.body.innerHTML = ''
  setup({ selection: { 'sc-1': 2 }, lines: { 'sc-1': state('sc-1', { remainingQuantity: 0, returnedQuantity: 3 }) } })
  expect(document.querySelector('[data-selected]')).toBeNull()
  document.body.innerHTML = ''
  setup({ mode: 'FULL_REMAINING', selection: { 'sc-1': 3 } })
  expect(document.querySelector('[data-selected="true"]')).not.toBeNull()
  expect(screen.queryByRole('button', { name: QTY })).toBeNull()
})

it('no inventa el importe elegible si viene ausente o mal formado', () => {
  setup({ lines: { 'sc-1': state('sc-1', { refundableMinor: '12.5' }) } })
  expect(screen.queryByText(/Reembolsable/)).not.toBeInTheDocument()
})

it('formatea cantidades con el formato de la tienda (es-CO / en-US)', () => {
  const big = state('sc-1', { soldQuantity: 1500, remainingQuantity: 1200, returnedQuantity: 300 })
  setup({ lines: { 'sc-1': big } })
  expect(screen.getByText('1.200 de 1.500 disponibles')).toBeVisible()
  document.body.innerHTML = ''
  setNumberLocale('en-US')
  setup({ lines: { 'sc-1': big } })
  expect(screen.getByText('1,200 de 1,500 disponibles')).toBeVisible()
  expect(screen.getByText('300 devueltas')).toBeVisible()
})

it('una línea agotada sigue visible, sin selector y con el motivo en texto enlazado por aria-describedby', () => {
  setup({ lines: { 'sc-1': state('sc-1', { returnedQuantity: 3, remainingQuantity: 0 }) } })
  const article = screen.getByRole('article', { name: 'Hamburguesa' })
  expect(article).toHaveAttribute('aria-disabled', 'true')
  expect(article).toHaveAccessibleDescription(/Ya se devolvió o está en proceso toda la cantidad vendida/)
  expect(within(article).getByText('Complementos')).toBeVisible()
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  // La línea bloqueada ya explica «No disponible»: no repite «A devolver 0».
  expect(within(article).queryByText('A devolver')).toBeNull()
})

it('respeta el motivo y mensaje del backend (pendiente)', () => {
  setup({ lines: { 'sc-1': state('sc-1', { pendingQuantity: 3, remainingQuantity: 0, blockedReason: 'PENDING_REFUND', blockedMessage: 'Solicitud #12 en revisión.' }) } })
  expect(screen.getByText('Solicitud #12 en revisión.')).toBeVisible()
  expect(resolveRefundBlock(state('x', { blockedReason: 'NOT_REFUNDABLE' }))).toBe('NOT_REFUNDABLE')
  expect(resolveRefundBlock(state('x'))).toBeNull()
})

it('un producto sin línea de devolución queda visible y bloqueado como sin cruce', () => {
  setup({ products: [burger, juice] })
  const article = screen.getByRole('article', { name: 'Jugo' })
  expect(article).toHaveAttribute('aria-disabled', 'true')
  expect(within(article).getByText('No se encontró el registro de esta línea para devolverla.')).toBeVisible()
  expect(screen.getAllByRole('button', { name: /^Cantidad a devolver de/ })).toHaveLength(1)
})

it('avisa de las líneas de devolución sin producto y no las muestra', () => {
  setup({ lines: { 'sc-1': state('sc-1'), ghost: state('ghost') } })
  expect(screen.getByRole('note')).toHaveTextContent('1 línea de devolución no corresponde a un producto de esta venta')
  expect(screen.getAllByRole('article')).toHaveLength(1)
})

it('en FULL_REMAINING las cantidades son de solo lectura', () => {
  const { onChangeQuantity } = setup({ mode: 'FULL_REMAINING', selection: { 'sc-1': 3 } })
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Aumentar/ })).not.toBeInTheDocument()
  expect(screen.getByText('A devolver').closest('p')).toHaveTextContent('3')
  expect(onChangeQuantity).not.toHaveBeenCalled()
})

it('disabled global bloquea los controles sin marcar la línea como no disponible', () => {
  const { onChangeQuantity } = setup({ disabled: true, selection: { 'sc-1': 1 } })
  expect(screen.getByRole('button', { name: QTY })).toBeDisabled()
  expect(screen.getByRole('button', { name: `Aumentar ${QTY}` })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: /Aumentar/ }))
  expect(onChangeQuantity).not.toHaveBeenCalled()
  expect(screen.getByRole('article')).not.toHaveAttribute('aria-disabled')
})

it('el destino por línea tiene etiqueta con el nombre del producto', async () => {
  const onChange = jest.fn()
  setup({ dispositions: { value: {}, options: [{ value: 'RESTOCK', label: 'Volver al inventario' }, { value: 'WASTE', label: 'Merma' }], onChange } })
  fireEvent.click(await option('Merma'))
  expect(onChange).toHaveBeenCalledWith('sc-1', 'WASTE')
})

it('línea ya devuelta por completo: no muestra el selector de condición', () => {
  setup({
    lines: { 'sc-1': state('sc-1', { returnedQuantity: 3, remainingQuantity: 0, refundableMinor: '0' }) },
    dispositions: { value: {}, options: [{ value: 'RESTOCK', label: 'Volver al inventario' }], onChange: jest.fn() }
  })
  expect(document.querySelector('[id$="-sc-1-disposition"]')).toBeNull()
})

it('lista los complementos sin líneas de árbol', () => {
  setup()
  const extras = screen.getByRole('region', { name: 'Complementos' })
  expect(extras).toHaveAttribute('data-layout', 'list')
  expect(extras.querySelector('ul.tree')).toBeNull()
})

const options = [{ value: 'RESTOCK', label: 'A inventario' }, { value: 'WASTE', label: 'Merma' }]
const restockBlocked: Partial<RefundLineState> = { disabledDispositions: ['RESTOCK'], dispositionHint: 'Este producto no maneja inventario: elige otro destino.' }

it('deshabilita las opciones de destino listadas y enlaza el aviso visible al selector', async () => {
  setup({ lines: { 'sc-1': state('sc-1', restockBlocked) }, dispositions: { value: {}, options, onChange: jest.fn() } })
  const select = destino()
  expect(await option('A inventario')).toHaveAttribute('aria-disabled', 'true')
  expect(screen.getByRole('option', { name: 'Merma' })).toHaveAttribute('aria-disabled', 'false')
  expect(screen.getByText('Este producto no maneja inventario: elige otro destino.')).toBeVisible()
  expect(select).toHaveAccessibleDescription('Este producto no maneja inventario: elige otro destino.')
  expect(select).toHaveAttribute('aria-invalid', 'false')
  expect(screen.getByText('Este producto no maneja inventario: elige otro destino.').closest('p')).toHaveAttribute('data-tone', 'info')
})

it('marca con una etiqueta de estado la línea que no se puede reintegrar al inventario, y solo esa', () => {
  setup({ lines: { 'sc-1': state('sc-1', restockBlocked) } })
  expect(screen.getAllByText('Sin reintegro a inventario')).toHaveLength(1)
})

it('sin RESTOCK deshabilitado no muestra la etiqueta de inventario', () => {
  setup()
  expect(screen.queryByText('Sin reintegro a inventario')).toBeNull()
})

it('si el destino vigente quedó deshabilitado no lo cambia: lo marca inválido y el aviso pasa a tono de advertencia', async () => {
  const onChange = jest.fn()
  setup({ lines: { 'sc-1': state('sc-1', restockBlocked) }, dispositions: { value: { 'sc-1': 'RESTOCK' }, options, onChange } })
  const select = destino()
  expect(select).toHaveValue('A inventario')
  expect(select).toHaveAttribute('aria-invalid', 'true')
  expect(screen.getByText('Este producto no maneja inventario: elige otro destino.').closest('p')).toHaveAttribute('data-tone', 'warning')
  expect(onChange).not.toHaveBeenCalled()
  fireEvent.click(await option('Merma'))
  expect(onChange).toHaveBeenCalledWith('sc-1', 'WASTE')
})

it('sin campos de destino por línea todo queda como antes', async () => {
  setup({ dispositions: { value: { 'sc-1': 'RESTOCK' }, options, onChange: jest.fn() } })
  const select = destino()
  await option('Merma')
  expect(screen.getAllByRole('option').every(item => item.getAttribute('aria-disabled') !== 'true')).toBe(true)
  expect(select).toHaveAttribute('aria-invalid', 'false')
  expect(select).not.toHaveAttribute('aria-describedby')
  expect(screen.queryByText(/inventario:/)).not.toBeInTheDocument()
})

it('un aviso en blanco no se muestra ni describe el selector', () => {
  setup({ lines: { 'sc-1': state('sc-1', { dispositionHint: '   ' }) }, dispositions: { value: {}, options, onChange: jest.fn() } })
  expect(screen.getByRole('combobox', { name: 'Destino de Hamburguesa' })).not.toHaveAttribute('aria-describedby')
})

it('2.2: la etiqueta "Sin reintegro a inventario" explica el motivo real de la línea, no una causa fija', () => {
  const missing = 'Este producto no está en el inventario de este comercio: elige otro destino.'
  setup({ lines: { 'sc-1': state('sc-1', { disabledDispositions: ['RESTOCK'], dispositionHint: missing }) } })
  expect(screen.getByText('Sin reintegro a inventario').closest('[title]')).toHaveAttribute('title', missing)
})

it('2.2: sin motivo informado usa un texto neutro que no afirma que el producto no gestiona stock', () => {
  setup({ lines: { 'sc-1': state('sc-1', { disabledDispositions: ['RESTOCK'], dispositionHint: '  ' }) } })
  const title = screen.getByText('Sin reintegro a inventario').closest('[title]')?.getAttribute('title') ?? ''
  expect(title).toBe('El dinero se devuelve, pero el producto no vuelve al inventario.')
  expect(title).not.toMatch(/no gestiona stock/)
})
