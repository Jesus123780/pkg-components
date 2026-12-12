import type { Meta, StoryObj } from '@storybook/react'

import { CreateExtra } from './index'

/**
 * Modal para crear, editar y eliminar complementos de un producto.
 *
 * Permite configurar precios, obligatoriedad, disponibilidad por stock
 * e imágenes personalizadas mediante renderImage.
 *
 * El estado y la persistencia son responsabilidad del consumidor.
 */
const meta: Meta<typeof CreateExtra> = {
  component: CreateExtra,
  title: 'organisms/CreateExtra',
  tags: ['autodocs'],
  args: {}
}

export default meta

type Story = StoryObj<typeof CreateExtra>

const argsExtra: Story['args'] = {
  LineItems: {
    Lines: [
      {
        exPid: '1',
        extraName: 'Queso adicional',
        extraPrice: 2500,
        exState: true,
        forEdit: true,
        manageStock: true,
        stock: 15,
        persistedStock: 15
      },
      {
        exPid: '2',
        extraName: 'Tocineta',
        extraPrice: 3500,
        exState: false,
        forEdit: true,
        manageStock: false
      },
      {
        exPid: null,
        extraName: 'Salsa especial',
        extraPrice: 1500,
        exState: false,
        forEdit: false,
        manageStock: true,
        stock: 10
      }
    ]
  },
  loading: false,
  modal: true,
  pId: 'example-product-id',
  selected: {
    loading: false,
    exPid: null
  },
  handleCleanLines: () => {},
  handleAdd: () => {},
  handleEdit: () => {},
  handleFocusChange: () => {},
  handleSelect: () => {},
  handleLineChange: () => {},
  handleRemove: () => {},
  onSubmitUpdate: async () => {
    return { success: true }
  },
  setModal: () => {}
}

/**
 * Vista principal con complementos nuevos y existentes.
 */
export const CreateExtraPrimary: Story = {
  args: {
    ...argsExtra
  }
}

/**
 * Modal sin complementos registrados.
 */
export const CreateExtraEmpty: Story = {
  args: {
    ...argsExtra,
    LineItems: {
      Lines: []
    }
  }
}

/**
 * Estado de carga durante una operación.
 */
export const CreateExtraLoading: Story = {
  args: {
    ...argsExtra,
    loading: true
  }
}

/**
 * Complemento existente seleccionado para edición.
 */
export const CreateExtraEditing: Story = {
  args: {
    ...argsExtra,
    selected: {
      loading: false,
      exPid: '1'
    }
  }
}

/**
 * Estado de eliminación de un complemento existente.
 */
export const CreateExtraDeleting: Story = {
  args: {
    ...argsExtra,
    selected: {
      loading: true,
      exPid: '1'
    }
  }
}

/**
 * Complemento nuevo con control de inventario habilitado.
 * La cantidad mínima permitida es una unidad.
 */
export const CreateExtraWithStock: Story = {
  args: {
    ...argsExtra,
    LineItems: {
      Lines: [
        {
          exPid: null,
          extraName: 'Queso adicional',
          extraPrice: 2500,
          exState: false,
          manageStock: true,
          stock: 10
        }
      ]
    }
  }
}

/**
 * Complemento existente con stock previamente registrado.
 *
 * El stock puede incrementarse, pero no reducirse por debajo
 * de persistedStock mediante este componente.
 */
export const CreateExtraPersistedStock: Story = {
  args: {
    ...argsExtra,
    selected: {
      loading: false,
      exPid: '1'
    },
    LineItems: {
      Lines: [
        {
          exPid: '1',
          extraName: 'Queso adicional',
          extraPrice: 2500,
          exState: false,
          forEdit: true,
          manageStock: true,
          stock: 15,
          persistedStock: 15
        }
      ]
    }
  }
}

/**
 * Complemento sin control de disponibilidad por inventario.
 */
export const CreateExtraWithoutStock: Story = {
  args: {
    ...argsExtra,
    LineItems: {
      Lines: [
        {
          exPid: null,
          extraName: 'Salsa especial',
          extraPrice: 1000,
          exState: false,
          manageStock: false
        }
      ]
    }
  }
}

/**
 * Complemento configurado como obligatorio.
 */
export const CreateExtraRequired: Story = {
  args: {
    ...argsExtra,
    LineItems: {
      Lines: [
        {
          exPid: null,
          extraName: 'Complemento obligatorio',
          extraPrice: 0,
          exState: true,
          manageStock: false
        }
      ]
    }
  }
}

/**
 * Visualización de errores de validación en nombre y precio.
 */
export const CreateExtraValidationErrors: Story = {
  args: {
    ...argsExtra,
    LineItems: {
      Lines: [
        {
          exPid: null,
          extraName: '',
          extraPrice: '',
          error: true,
          errorName: true,
          errorPrice: true,
          messageError: 'El nombre es obligatorio',
          exState: false,
          manageStock: false
        }
      ]
    }
  }
}

/**
 * Complementos previamente guardados.
 *
 * El botón de guardado general permanece deshabilitado
 * cuando no existen filas nuevas.
 */
export const CreateExtraSaved: Story = {
  args: {
    ...argsExtra,
    LineItems: {
      Lines: [
        {
          exPid: '1',
          extraName: 'Queso adicional',
          extraPrice: 2500,
          forEdit: true,
          exState: false,
          manageStock: true,
          stock: 15,
          persistedStock: 15
        }
      ]
    }
  }
}

/**
 * Guardado no confirmado.
 *
 * El modal permanece abierto cuando el resultado
 * de la operación no confirma su éxito.
 */
export const CreateExtraSaveError: Story = {
  args: {
    ...argsExtra,
    onSubmitUpdate: async () => {
      return { success: false }
    }
  }
}

/**
 * Personalización del complemento mediante un slot de imagen.
 *
 * La carga, actualización y eliminación de imágenes
 * son responsabilidad del consumidor.
 */
export const CreateExtraWithImage: Story = {
  args: {
    ...argsExtra,
    renderImage: (line) => {
      return (
        <div
          role='img'
          aria-label={`Imagen de ${line.extraName}`}
          style={{
            width: 56,
            height: 56,
            display: 'grid',
            placeItems: 'center',
            backgroundColor: 'var(--color-neutral-gray-light)',
            borderRadius: 'var(--border-radius-xs)'
          }}
        >
          {line.extraName?.charAt(0)}
        </div>
      )
    }
  }
}
