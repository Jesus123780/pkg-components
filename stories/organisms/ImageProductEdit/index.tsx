import React from 'react'
import { ImageCropModal, type ImageCropFlip } from '../ImageCropModal'
import { ImageUploader } from './components/ImageUploader'

export interface IImageProductEdit {
  inputRef: React.RefObject<HTMLInputElement>
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>
  preview: string
  open: boolean
  loading: boolean
  formattedList: string
  imageSrc: string | null
  crop: { x: number, y: number }
  zoom: number
  rotation: number
  setCrop: React.Dispatch<React.SetStateAction<{ x: number, y: number }>>
  setZoom: React.Dispatch<React.SetStateAction<number>>
  setRotation: React.Dispatch<React.SetStateAction<number>>
  /** Optional mirror state (from `useImageUploaderProduct`); enables flip buttons. */
  flip?: ImageCropFlip
  setFlip?: (flip: ImageCropFlip) => void
  onCropComplete: (croppedArea: any, croppedPixels: any) => void
  showCroppedImage: () => Promise<void>
  handleDrop: (event: React.DragEvent<HTMLDivElement>) => Promise<void>
  handleClose: () => void
  handleRemoveImage: () => void
  error: string
  /** Uploader reducido para formularios densos. */
  compact?: boolean
}

export const ImageProductEdit: React.FC<IImageProductEdit> = ({
  inputRef,
  onFileChange,
  preview,
  open,
  imageSrc,
  crop,
  zoom,
  error,
  rotation,
  formattedList,
  loading,
  setCrop,
  setZoom,
  setRotation,
  flip,
  setFlip,
  handleDrop,
  onCropComplete,
  showCroppedImage,
  handleClose,
  handleRemoveImage,
  compact = false
}) => {
  return (
    <div>
      <ImageUploader
        inputRef={inputRef}
        loading={loading}
        onFileChange={onFileChange}
        handleRemoveImage={handleRemoveImage}
        preview={preview}
        formattedList={formattedList}
        error={error}
        handleDrop={handleDrop}
        compact={compact}
      />
      <ImageCropModal
        show={open}
        imageSrc={imageSrc}
        crop={crop}
        zoom={zoom}
        rotation={rotation}
        setCrop={setCrop}
        setZoom={setZoom}
        setRotation={setRotation}
        flip={flip}
        setFlip={setFlip}
        onCropComplete={onCropComplete}
        onConfirm={showCroppedImage}
        onClose={handleClose}
        title='Edita la imagen del producto'
      />
    </div>
  )
}
