import type { Meta, StoryObj } from '@storybook/react'
import { fn } from '@storybook/test'
import { useArgs } from '@storybook/preview-api'
import { Toast, ToastPosition, type ToastProps } from './index'

const meta: Meta<typeof Toast> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Presenta avisos temporales agrupados por posición. Cada elemento de `toastList` necesita un identificador estable, un título y una descripción. El padre retira el aviso cuando `deleteToast` recibe su identificador como texto.\n\n' +
          'En **Avisos apilados**, pasa el cursor para desplegar la pila y desliza una tarjeta para eliminarla. Ajusta `maxVisible` y `stackTransitionDuration`. Para el cierre automático activa `autoDelete` y define `autoDeleteTime` en milisegundos.'
      }
    }
  },
  title: 'molecules/Toast',
  component: Toast,
  args: {
    autoDelete: false,
    autoDeleteTime: 5000,
    pauseOnHover: true,
    maxVisible: 5,
    position: ToastPosition['top-right'],
    stackTransitionDuration: 520,
    deleteToast: fn()
  },
  argTypes: {
    position: { control: 'select', options: Object.values(ToastPosition), description: 'Ubicación predeterminada de la pila.' },
    maxVisible: { control: { type: 'number', min: 1 }, description: 'Máximo de tarjetas visibles en cada ubicación.' },
    stackTransitionDuration: { control: { type: 'number', min: 0, step: 50 }, description: 'Duración de apertura y cierre en milisegundos.' },
    autoDeleteTime: { control: { type: 'number', min: 0, step: 500 }, description: 'Tiempo hasta el cierre automático, en milisegundos.' },
    deleteToast: { control: false, description: 'Recibe el identificador al terminar la salida.' },
    stackHoverLift: { table: { disable: true } },
    stackHoverScale: { table: { disable: true } }
  },
  render: function Notifications (args) {
    const [, updateArgs] = useArgs<ToastProps>()
    return (
      <>
        <button type='button' onClick={() => updateArgs({ toastList: notices })}>Mostrar tres avisos</button>
        <Toast
          {...args}
          deleteToast={id => {
            updateArgs({ toastList: args.toastList.filter(toast => String(toast.id) !== id) })
            args.deleteToast(id)
          }}
        />
      </>
    )
  }
}

export default meta
type Story = StoryObj<typeof Toast>

const notices = [
  { id: 1, backgroundColor: 'success', title: 'Pedido guardado', description: 'Puedes consultarlo en Pedidos.' },
  { id: 2, backgroundColor: 'warning', title: 'Pocas existencias', description: 'Quedan dos unidades disponibles.' },
  { id: 3, backgroundColor: 'error', title: 'Caja cerrada', description: 'Abre tu turno de caja antes de cobrar.' }
]

export const ConEnlace: Story = {
  name: 'Con enlace en el mensaje',
  args: { toastList: [{ id: 'link', backgroundColor: 'warning', title: 'Venta sin productos', description: 'Para anularla usa «Cancelar venta».', link: { text: 'Cancelar venta', href: '/' } }] }
}

export const TemplateToast: Story = {
  name: 'Un aviso',
  args: { toastList: notices.slice(0, 1) }
}

export const MultipleToasts: Story = {
  name: 'Avisos apilados',
  args: { toastList: notices }
}

export const CierreAutomatico: Story = {
  name: 'Cierre automático con pausa',
  args: { toastList: [], autoDelete: true, showProgress: true },
  parameters: {
    docs: { description: { story: 'Pulsa «Mostrar tres avisos» y deja el puntero sobre uno para pausar su temporizador.' } }
  }
}
