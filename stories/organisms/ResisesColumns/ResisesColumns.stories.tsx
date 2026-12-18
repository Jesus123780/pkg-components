import React, { useEffect, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { fn } from '@storybook/test'
import { ResisesColumns, type InitialDividerPosition } from './index'
import styles from './ResisesColumns.stories.module.css'

type Props = React.ComponentProps<typeof ResisesColumns>

const guide = `
Cada hijo directo de **ResisesColumns** ocupa una columna. Arrastra el separador entre el catálogo y el pedido. Los valores en píxeles muestran el ancho real de cada panel. En **Actions** puedes consultar las proporciones que recibe la aplicación.

### Cómo ajustar las columnas

| Acción | Resultado |
| --- | --- |
| Arrastrar con el ratón o el dedo | Redistribuye el ancho entre las dos columnas vecinas. |
| Doble clic en el separador | Divide el ancho de esa pareja en dos partes iguales, si hay espacio. |
| Tab o Mayús + Tab | Mueve el foco entre los separadores habilitados. |
| ← o → | Desplaza el separador un paso. Por defecto, el paso equivale al 2 % del ancho interior total. |
| Inicio (Home) | Reduce la columna izquierda a su mínimo. |
| Fin (End) | Reduce la columna derecha a su mínimo. |

### Proporciones y espacio disponible

Las claves \`__0\`, \`__1\`, \`__2\` siguen el orden de los hijos. Con dos columnas, el reparto inicial es 60/40. Con cualquier otra cantidad se reparte por igual. Los pesos positivos se normalizan a porcentajes. Por ejemplo, \`{ __0: 3, __1: 1 }\` equivale a 75/25 antes de aplicar los mínimos.

**lastMinWidth se aplica a todas las columnas.** El mínimo predeterminado es 440 px por columna. Dos paneles necesitan al menos 880 px interiores para caber y algo más para mover el separador. Si falta espacio, el contenedor permite desplazamiento horizontal. El primer ejemplo usa 140 px para que puedas probarlo en una ventana pequeña.

Los eventos entregan porcentajes de todo el ancho interior, redondeados a cuatro decimales. El lector de pantalla anuncia el porcentaje de la columna izquierda dentro de la pareja activa.
`

function Panel ({ name }: { name: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState<number>()

  useEffect(() => {
    const element = ref.current
    // eslint-disable-next-line
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry.contentRect.width))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={styles.panel}>
      <span>{name}</span>
      <strong>{width ?? '…'} <small>px</small></strong>
    </div>
  )
}

const salesPanels = [<Panel key='catalog' name='Catálogo' />, <Panel key='order' name='Pedido' />]

const example = (story: string, code: string) => ({
  docs: { description: { story }, source: { language: 'tsx', code } }
})

const meta = {
  title: 'organisms/ResisesColumns',
  component: ResisesColumns,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: { description: { component: guide } }
  },
  args: {
    children: salesPanels,
    initialDividerPosition: { __0: 60, __1: 40 },
    lastMinWidth: '140px',
    padding: '12px',
    height: '280px',
    backgroundColor: '#f4f5f7',
    resizeStep: 2,
    disabled: false,
    onResizeStart: fn(),
    onResize: fn(),
    onResizeEnd: fn()
  },
  argTypes: {
    children: {
      control: false,
      description: 'Un elemento React por panel. Agrupa el contenido de cada columna en su propio elemento. Un único hijo se muestra sin separador.',
      table: { category: 'Distribución' }
    },
    initialDividerPosition: {
      control: 'object',
      description: 'Pesos por índice. Las claves ausentes usan su valor predeterminado. Un valor no positivo o no finito se sustituye por una parte igual. Cambiar los valores o la cantidad de columnas reinicia el reparto.',
      table: { category: 'Distribución', defaultValue: { summary: 'null' } }
    },
    lastMinWidth: {
      control: 'text',
      description: 'Ancho mínimo de cada columna. Usa una longitud que el navegador pueda resolver en píxeles, por ejemplo 240px o 15rem.',
      table: { category: 'Distribución', defaultValue: { summary: '440px' } }
    },
    resizeStep: {
      control: { type: 'number', min: 0.1, step: 0.5 },
      description: 'Paso de las flechas en puntos porcentuales del ancho interior total. El mínimo efectivo es 0,1.',
      table: { category: 'Interacción', defaultValue: { summary: '2' } }
    },
    disabled: {
      control: 'boolean',
      description: 'Bloquea los separadores y los retira del recorrido con Tab. El contenido de los paneles sigue disponible.',
      table: { category: 'Interacción', defaultValue: { summary: 'false' } }
    },
    height: {
      control: 'text',
      description: 'Altura CSS del contenedor. Para usar 100%, define también la altura del padre.',
      table: { category: 'Presentación', defaultValue: { summary: 'calc(100vh - 100px)' } }
    },
    padding: {
      control: 'text',
      description: 'Espacio interior del contenedor. Se descuenta antes de calcular el ancho disponible.',
      table: { category: 'Presentación', defaultValue: { summary: '15px' } }
    },
    backgroundColor: {
      control: 'color',
      description: 'Fondo del contenedor, visible alrededor de los paneles cuando tienen espacio exterior.',
      table: { category: 'Presentación', defaultValue: { summary: '#f4f5f7' } }
    },
    className: {
      control: 'text',
      description: 'Clase CSS adicional en el contenedor exterior.',
      table: { category: 'Presentación', defaultValue: { summary: "''" } }
    },
    style: {
      control: 'object',
      description: 'Estilos en línea del contenedor. Tienen prioridad sobre height, padding y backgroundColor.',
      table: { category: 'Presentación' }
    },
    onResizeStart: {
      control: false,
      description: 'Recibe la distribución al iniciar el arrastre o antes de cada ajuste con el teclado.',
      table: { category: 'Eventos' }
    },
    onResize: {
      control: false,
      description: 'Recibe los porcentajes durante el arrastre, al usar el teclado y al equilibrar. Úsalo para actualizar vistas en vivo.',
      table: { category: 'Eventos' }
    },
    onResizeEnd: {
      control: false,
      description: 'Recibe el reparto final al soltar, cancelar, perder la captura o perder el foco de la ventana. También se ejecuta tras cada tecla de ajuste y al equilibrar.',
      table: { category: 'Eventos' }
    }
  }
} satisfies Meta<typeof ResisesColumns>

export default meta
type Story = StoryObj<typeof meta>

export const TemplateResisesColumns: Story = {
  name: 'Catálogo y pedido',
  parameters: example(
    'Arrastra la barra vertical o enfócala con Tab y pulsa las flechas. Haz doble clic para volver a dos paneles iguales.',
    `import { ResisesColumns } from 'pkg-components'

<ResisesColumns height="280px" padding="12px" lastMinWidth="140px">
  <section>Catálogo</section>
  <aside>Pedido</aside>
</ResisesColumns>`
  ),
  render: (args) => (
    <div className={styles.demo}>
      <ResisesColumns {...args} />
      <p>{(args.disabled ?? false)
        ? 'Los separadores están bloqueados.'
        : 'Arrastra la barra para ajustar el ancho. Haz doble clic para igualar ambos paneles.'}</p>
    </div>
  )
}

export const TresColumnas: Story = {
  name: 'Tres columnas independientes',
  args: {
    children: [<Panel key='groups' name='Categorías' />, ...salesPanels],
    initialDividerPosition: { __0: 1, __1: 2, __2: 1 },
    resizeStep: 5
  },
  parameters: example(
    'Los pesos 1, 2 y 1 producen un reparto de 25/50/25 cuando hay espacio. Mueve el primer separador y observa que el pedido conserva su ancho. Cada flecha mueve el 5 % del total.',
    `<ResisesColumns height="280px" padding="12px" lastMinWidth="140px"
  initialDividerPosition={{ __0: 1, __1: 2, __2: 1 }} resizeStep={5}>
  <nav>Categorías</nav>
  <section>Catálogo</section>
  <aside>Pedido</aside>
</ResisesColumns>`
  )
}

export const EspacioReducido: Story = {
  name: 'Ancho insuficiente y desplazamiento',
  args: { lastMinWidth: '240px', style: { maxWidth: '420px' } },
  parameters: example(
    'Los dos mínimos suman 480 px y el contenedor mide como máximo 420 px. Desplázate horizontalmente para ver el pedido. El separador se deshabilita porque la pareja no tiene espacio para ajustarse.',
    `<ResisesColumns height="280px" padding="12px" lastMinWidth="240px" style={{ maxWidth: '420px' }}>
  <section>Catálogo</section>
  <aside>Pedido</aside>
</ResisesColumns>`
  )
}

export const Bloqueado: Story = {
  name: 'Distribución bloqueada',
  args: { disabled: true, initialDividerPosition: { __0: 70, __1: 30 } },
  parameters: example(
    'Activa disabled mientras se carga una preferencia guardada. Desactívalo en Controls para permitir el ajuste.',
    `<ResisesColumns disabled height="280px" padding="12px" lastMinWidth="140px"
  initialDividerPosition={{ __0: 70, __1: 30 }}>
  <section>Catálogo</section>
  <aside>Pedido</aside>
</ResisesColumns>`
  )
}

export const UnaColumna: Story = {
  name: 'Una sola columna',
  args: { children: <Panel name='Catálogo' />, initialDividerPosition: null },
  parameters: example(
    'Un único panel ocupa el ancho disponible. Al añadir o quitar hijos, el componente vuelve a calcular el reparto inicial.',
    `<ResisesColumns height="280px" padding="12px" lastMinWidth="140px">
  <section>Catálogo</section>
</ResisesColumns>`
  )
}

function SavedLayout (args: Props) {
  const [saved, setSaved] = useState<InitialDividerPosition | null>(null)
  const [visible, setVisible] = useState(true)
  return (
    <div className={styles.demo}>
      {visible && (
        <ResisesColumns
          {...args}
          initialDividerPosition={saved ?? args.initialDividerPosition}
          onResizeEnd={(positions) => {
            setSaved(positions)
            args.onResizeEnd?.(positions)
          }}
        />
      )}
      <div className={styles.toolbar}>
        <button type='button' onClick={() => setVisible(!visible)}>
          {visible ? 'Ocultar paneles' : 'Mostrar paneles'}
        </button>
        <output>{saved !== null ? JSON.stringify(saved) : 'Sin ajustes guardados'}</output>
      </div>
    </div>
  )
}

export const GuardarDistribucion: Story = {
  name: 'Guardar y restaurar el reparto',
  render: (args) => <SavedLayout {...args} />,
  parameters: example(
    'Ajusta el ancho, oculta los paneles y vuelve a mostrarlos. El padre conserva los porcentajes en memoria hasta que recargues la página. Para conservarlos entre sesiones, guarda la preferencia en onResizeEnd y recupérala al abrir la vista.',
    `import { useState } from 'react'
import { ResisesColumns, type InitialDividerPosition } from 'pkg-components'

function Venta () {
  const [saved, setSaved] = useState<InitialDividerPosition | null>(null)
  const [visible, setVisible] = useState(true)

  return (
    <>
      {visible && (
        <ResisesColumns height="280px" padding="12px" lastMinWidth="140px"
          initialDividerPosition={saved} onResizeEnd={setSaved}>
          <section>Catálogo</section>
          <aside>Pedido</aside>
        </ResisesColumns>
      )}
      <button type="button" onClick={() => setVisible(!visible)}>
        {visible ? 'Ocultar paneles' : 'Mostrar paneles'}
      </button>
    </>
  )
}`
  )
}
