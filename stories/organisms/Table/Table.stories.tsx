import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Section, Table } from './index'

const meta: Meta<typeof Table> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Presenta registros de `data` mediante columnas definidas en `titles`. Usa claves estables y asigna el ancho según el contenido de cada columna.\n\n' +
          'Compara la tabla con filas y el estado vacío. Ajusta `pagination.pageSize` al tamaño de página y utiliza `renderBody` cuando una celda necesite una presentación especial.'
      }
    }
  },
  component: Table,
  title: 'organisms/Table',
  args: {}
}

export default meta

type Story = StoryObj<typeof Table>

const data = [
  {
    id: '1',
    name: 'Andrea Rodríguez',
    email: '',
    role: 'Admin',
    status: true
  },
  {
    id: '2',
    name: 'Juan Torres',
    email: '',
    role: 'Ventas',
    status: false
  },
  {
    id: '3',
    name: 'Carolina Rivera',
    email: '',
    role: 'Ventas',
    status: true
  }
]

const titles: React.ComponentProps<typeof Table>['titles'] = [
  {
    name: 'Nombre',
    width: '1fr',
    justify: 'flex-start',
    key: 'name'
  },
  {
    name: 'Rol',
    width: '1fr',
    justify: 'flex-start',
    key: 'role'
  },
  {
    name: 'Estado',
    width: '1fr',
    justify: 'flex-start',
    key: 'status'
  },
  {
    name: 'Identificador',
    width: '1fr',
    justify: 'flex-start',
    key: 'id'
  }
]

export const TablePrimary: Story = {
  name: 'Equipo de la tienda',
  args: {
    titles,
    data,
    enableColumnResize: true,
    enableColumnDrag: true,
    renderBody: (rows, columns) => rows.map(item => (
      <Section key={item.id} columnWidth={columns} padding='10px 0'>
        <span>{item.name}</span>
        <span>{item.role}</span>
        <span>{item.status === true ? 'Activo' : 'Inactivo'}</span>
        <span>{item.id}</span>
      </Section>
    ))
  }
}

export const TableWithOutRows: Story = {
  name: 'Sin registros',
  args: { ...TablePrimary.args, data: [] }
}

export const Cargando: Story = {
  args: { ...TablePrimary.args, data: [], loading: true }
}

/** Contenedor angosto: la primera columna queda fija durante el desplazamiento horizontal. */
export const PrimeraColumnaFija: Story = {
  name: 'Primera columna fija',
  args: { ...TablePrimary.args, stickyFirstColumn: true, enableColumnDrag: false },
  decorators: [(StoryFn) => <div style={{ maxWidth: 360 }}><StoryFn /></div>]
}
