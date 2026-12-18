import React, { useRef, useState } from 'react'
import { fn } from '@storybook/test'
import type { Meta, StoryObj } from '@storybook/react'
import { ImageProductEdit } from './index'

const meta: Meta<typeof ImageProductEdit> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 480 },
      description: {
        component: 'Prepara una imagen de producto antes de guardarla. Conecta `inputRef` y `onFileChange` con la selección del archivo y usa `preview` para la vista previa.\n\n' +
          'Mantén el recorte, la rotación y el acercamiento en el padre. Usa `onCropComplete` para recoger la región seleccionada antes de generar la portada.'
      }
    }
  },
  component: ImageProductEdit,
  title: 'atoms/ImageProductEdit',
  args: {
    compact: false,
    loading: false,
    error: '',
    formattedList: 'PNG, JPEG, WebP',
    preview: '/api/images/card-burger.webp',
    onCropComplete: fn()
  },
  render: function ProductImage (args) {
    // eslint-disable-next-line
    const inputRef = useRef<HTMLInputElement>(null!)
    const [preview, setPreview] = useState(args.preview)
    const [source, setSource] = useState<string | null>(null)
    const [crop, setCrop] = useState({ x: 0, y: 0 })
    const [zoom, setZoom] = useState(1)
    const [rotation, setRotation] = useState(0)
    React.useEffect(() => setPreview(args.preview), [args.preview])

    const selectFile = async (file?: File) => {
      if (file == null || !file.type.startsWith('image/')) return
      const reader = new FileReader()
      reader.onload = () => {
        setCrop({ x: 0, y: 0 })
        setZoom(1)
        setRotation(0)
        setSource(String(reader.result))
      }
      reader.readAsDataURL(file)
    }

    return (
      <ImageProductEdit
        {...args}
        inputRef={inputRef}
        preview={preview}
        imageSrc={source}
        open={source !== null}
        crop={crop}
        setCrop={setCrop}
        zoom={zoom}
        setZoom={setZoom}
        rotation={rotation}
        setRotation={setRotation}
        onFileChange={async event => await selectFile(event.target.files?.[0])}
        handleDrop={async event => await selectFile(event.dataTransfer.files[0])}
        handleRemoveImage={() => setPreview('')}
        handleClose={() => setSource(null)}
        showCroppedImage={async () => {
          setPreview(source ?? '')
          setSource(null)
        }}
      />
    )
  }
}
export default meta
type Story = StoryObj<typeof ImageProductEdit>

export const ImageProductEditComponent: Story = {
  name: 'Portada del producto',
  parameters: {
    docs: { description: { story: 'El ejemplo muestra el archivo original y registra las coordenadas de recorte en Actions. No genera ni sube un archivo nuevo.' } }
  }
}
export const Compacto: Story = { args: { compact: true } }
