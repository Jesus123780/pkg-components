import React from 'react'
import { useArgs } from '@storybook/preview-api'
import { Toast, type ToastProps } from './index'

export default {
  title: 'molecules/Toast',
  component: Toast,
  argTypes: {
    backgroundColor: { control: 'color' }
  }
}

const Template = (args: ToastProps) => {
  const [, updateArgs] = useArgs<ToastProps>()

  return (
    <Toast
      {...args}
      deleteToast={(id) => {
        updateArgs({
          toastList: args.toastList.filter((toast) => String(toast.id) !== id)
        })
        args.deleteToast?.(id)
      }}
    />
  )
}

export const TemplateToast = Template.bind({})
// @ts-expect-error Storybook's bound story type does not expose custom args.
TemplateToast.args = {
  toastList: [
    {
      backgroundColor: 'red',
      id: 1,
      title: 'Title',
      description: 'Description'
    }
  ]
}

export const MultipleToasts = Template.bind({})
// @ts-expect-error Storybook's bound story type does not expose custom args.
MultipleToasts.args = {
  toastList: [
    {
      backgroundColor: 'red',
      title: 'Title 1',
      description: 'Description 1',
      id: 1
    },
    {
      backgroundColor: 'green',
      title: 'Title 2',
      description: 'Description 2',
      id: 2
    },
    {
      backgroundColor: 'blue',
      title: 'Title 3',
      description: 'Description 3',
      id: 3
    }
  ]
}
