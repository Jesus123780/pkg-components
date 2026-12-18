import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'

import {
  ButtonSuccess,
  type ButtonSuccessPhase
} from './index'

const meta = {
  title: 'Molecules/ButtonSuccess',
  component: ButtonSuccess,
  tags: ['autodocs'],

  parameters: {
    layout: 'centered',
    docs: { description: { component: 'Botón que acompaña una operación desde el envío hasta el resultado. Usa `phase` para distinguir el procesamiento, el éxito y el error. Si conoces el avance, proporciona `progress`. En caso contrario, usa `indeterminate`.' } }
  },

  args: {
    text: 'Confirmar venta',
    width: 200,
    disabled: false,
    collapseWhileWaiting: true
  },

  argTypes: {
    phase: {
      control: 'select',
      options: [
        'idle',
        'submitting',
        'processing',
        'awaiting-confirmation',
        'success',
        'error'
      ]
    },

    progress: {
      control: {
        type: 'range',
        min: 0,
        max: 100,
        step: 1
      }
    },

    collapseWhileWaiting: {
      control: 'boolean'
    },

    onClick: {
      action: 'clicked'
    }
  }
} satisfies Meta<typeof ButtonSuccess>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Submitting: Story = {
  args: {
    phase: 'submitting'
  }
}

export const Processing: Story = {
  args: {
    phase: 'processing'
  }
}

export const AwaitingConfirmation: Story = {
  args: {
    phase: 'awaiting-confirmation'
  }
}

export const AwaitingWithoutCollapse: Story = {
  args: {
    phase: 'awaiting-confirmation',
    collapseWhileWaiting: false
  }
}

export const Success: Story = {
  args: {
    phase: 'success'
  }
}

export const Error: Story = {
  args: {
    phase: 'error'
  }
}

export const RealProgress: Story = {
  args: {
    phase: 'processing',
    progress: 45,
    collapseWhileWaiting: false
  }
}

/** Sin progreso real del backend: actividad sin porcentaje (registrar una venta). */
export const Indeterminate: Story = {
  args: {
    phase: 'processing',
    indeterminate: true,
    collapseWhileWaiting: false,
    width: 260,
    labels: { processing: 'Registrando venta…' }
  }
}

export const FullWidth: Story = {
  args: {
    width: '100%'
  },

  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    )
  ]
}

export const CustomLabels: Story = {
  args: {
    width: 240,
    phase: 'awaiting-confirmation',
    collapseWhileWaiting: false,

    labels: {
      idle: 'Registrar devolución',
      submitting: 'Solicitando…',
      processing: 'Validando devolución…',
      'awaiting-confirmation': 'Esperando autorización…',
      success: '¡Devuelto!',
      error: 'Volver a intentar'
    }
  }
}

export const LegacyLoading: Story = {
  args: {
    loading: true
  }
}

export const LegacyFinished: Story = {
  args: {
    finished: true
  }
}

const PHASES: ButtonSuccessPhase[] = [
  'idle',
  'submitting',
  'processing',
  'awaiting-confirmation',
  'success',
  'error'
]

const InteractiveExample = () => {
  const [phase, setPhase] =
    useState<ButtonSuccessPhase>('idle')

  const [progress, setProgress] = useState(0)

  return (
    <div
      style={{
        display: 'grid',
        gap: 24,
        width: 320
      }}
    >
      <ButtonSuccess
        text="Confirmar venta"
        width="100%"
        phase={phase}
        progress={
          phase === 'processing'
            ? progress
            : undefined
        }
        collapseWhileWaiting
        onClick={() => {
          setProgress(0)
          setPhase('submitting')
        }}
      />

      <label>
        Estado del backend

        <select
          value={phase}
          onChange={(event) => {
            setPhase(
              event.target.value as ButtonSuccessPhase
            )
          }}
        >
          {PHASES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label>
        Progreso: {progress}%

        <input
          type="range"
          min={0}
          max={99}
          value={progress}
          onChange={(event) => {
            setProgress(Number(event.target.value))
            setPhase('processing')
          }}
        />
      </label>

      <button
        type="button"
        onClick={() => {
          setPhase('idle')
          setProgress(0)
        }}
      >
        Reiniciar operación
      </button>
    </div>
  )
}

export const Interactive: Story = {
  render: () => <InteractiveExample />
}
