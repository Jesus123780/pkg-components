import type { Meta, StoryObj } from '@storybook/react'
import { ArgTypes, Description, Source, Title } from '@storybook/blocks'
import { PdfSalesInvoice } from './index'
import { mockData } from './mockData'
import { PdfContainer } from '../PdfContainer'

const meta: Meta<typeof PdfSalesInvoice> = {
  tags: ['autodocs'],
  title: 'templates/PdfSalesInvoice',
  component: PdfSalesInvoice,
  args: { data: mockData },
  argTypes: {
    data: { control: 'object', description: 'Datos de la tienda, el cliente, los productos, el total y el cambio.' },
    numberFormat: { control: false, description: 'Formatea cada importe para la moneda de la tienda.' }
  },
  parameters: {
    docs: {
      description: {
        component: 'Genera una factura de venta en formato A4. La plantilla recibe los datos de la operación en `data`. Proporciona `products` con las líneas de venta y `client` con los datos del comprador.'
      },
      page: () => (
        <>
          <Title />
          <Description />
          <h2>Mostrar la factura</h2>
          <p>El visor PDF de esta versión falla al montarse con React 19 en Storybook. Puedes consultar aquí los datos y el código sin iniciar el visor.</p>
          <Source language='tsx' code={'<PdfContainer>\n  <PdfSalesInvoice data={venta} />\n</PdfContainer>'} />
          <ArgTypes />
          <h2>Descargar el archivo</h2>
          <p>Invoca la función desde la acción de descarga. El nombre del archivo incluye la extensión.</p>
          <Source language='tsx' code={"await generatePdfDocumentInvoice({ data: venta, titleFile: 'factura.pdf' })"} />
        </>
      )
    }
  }
}
export default meta

export const Default: StoryObj<typeof PdfSalesInvoice> = {
  render: args => (
    <PdfContainer>
      <PdfSalesInvoice {...args} />
    </PdfContainer>
  )
}
