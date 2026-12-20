import React, { useState } from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { FilterBar, FilterToggle } from './index'
import { SegmentedControl } from '../../molecules/SegmentedControl'
import { InputQuery } from '../../molecules/Inputs/InputQuery'
import { NewSelect } from '../../molecules/Inputs/InputSelect.js/NewSelect'
import { ReportDateRangePicker, type ReportDateRangeValue } from '../../molecules/ReportDateRangePicker'

interface Option { id: string, label: string }
const SUPPLIERS: Option[] = [{ id: '1', label: 'Distribuidora Sur' }, { id: '2', label: 'Lácteos del Valle' }]

const Demo = ({ layout = 'auto', withFilters = false }: { layout?: 'auto' | 'stacked', withFilters?: boolean }) => {
  const [status, setStatus] = useState('ALL')
  const [pending, setPending] = useState(withFilters)
  const [search, setSearch] = useState(withFilters ? 'OC 12' : '')
  const [supplier, setSupplier] = useState<Option | null>(withFilters ? SUPPLIERS[0] : null)
  const [range, setRange] = useState<ReportDateRangeValue | null>(null)
  const chips = [
    ...(search !== '' ? [{ id: 'search', label: 'Búsqueda', value: search, onRemove: () => setSearch('') }] : []),
    ...(supplier != null ? [{ id: 'supplier', label: 'Proveedor', value: supplier.label, onRemove: () => setSupplier(null) }] : []),
    ...(pending ? [{ id: 'pending', label: 'Con', value: 'unidades por facturar', onRemove: () => setPending(false) }] : [])
  ]
  return (
    <FilterBar
      activeFilters={chips}
      fields={(
        <>
          <div style={{ width: 240 }}>
            <NewSelect<Option>
              ariaLabel='Proveedor'
              autoSelectDefault={false}
              clearable
              density='compact'
              getOptionLabel={option => option.label}
              getOptionValue={option => option.id}
              name='story-supplier'
              onValueChange={(_, option) => setSupplier(option ?? null)}
              options={SUPPLIERS}
              placeholder='Todos los proveedores'
              value={supplier?.id ?? null}
            />
          </div>
          <ReportDateRangePicker density='compact' label='' onChange={setRange} onClear={() => setRange(null)} value={range} />
        </>
      )}
      layout={layout}
      onClearAll={() => { setSearch(''); setSupplier(null); setPending(false); setRange(null) }}
      resultCount={withFilters ? 3 : 24}
      search={<InputQuery dataForm={{ search }} density='compact' handleChange={event => setSearch(event.target.value)} placeholder='Buscar recepción, orden o proveedor' />}
      toggles={<FilterToggle checked={pending} count={4} label='Por facturar' onChange={setPending} />}
      views={(
        <SegmentedControl
          ariaLabel='Estado'
          onChange={setStatus}
          options={[{ value: 'ALL', label: 'Todas', count: 24 }, { value: 'POSTED', label: 'Registradas', count: 22 }, { value: 'REVERSED', label: 'Revertidas', count: 2 }]}
          value={status}
          variant='chips'
        />
      )}
    />
  )
}

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Barra compacta para filtrar listas. Solo distribuye lo que recibe: vistas (`views`), criterios independientes (`toggles`, con `FilterToggle`), acciones, búsqueda y campos. Debajo muestra los filtros aplicados como chips removibles y el número de resultados.\n\n' +
          'Con `layout="auto"` usa una sola fila cuando el contenedor mide 1180 px o más, dos niveles en anchos medios y una columna en contenedores angostos. Usa controles `density="compact"` (44 px): `InputQuery`, `NewSelect`, `ReportDateRangePicker`. El estado, las consultas y las reglas de negocio quedan en la pantalla.'
      }
    }
  },
  title: 'organisms/FilterBar',
  component: FilterBar
} satisfies Meta<typeof FilterBar>

export default meta
type Story = StoryObj<typeof meta>

export const SinFiltros: Story = { render: () => <Demo /> }
export const ConFiltros: Story = { render: () => <Demo withFilters /> }
export const DosNiveles: Story = { render: () => <Demo layout='stacked' /> }
export const Cargando: Story = { args: { loading: true, resultCount: null, search: <InputQuery dataForm={{ search: 'arroz' }} density='compact' handleChange={() => undefined} loading placeholder='Buscar' /> } }
