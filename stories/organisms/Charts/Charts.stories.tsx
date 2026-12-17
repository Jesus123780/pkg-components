import React from 'react'
import { type StoryFn, type Meta } from '@storybook/react'
import { HorizontalBarChart, BarChat } from './index'

export default {
  title: 'organisms/Charts',
  component: HorizontalBarChart
} as Meta

const Template: StoryFn<typeof HorizontalBarChart> = (args) => <HorizontalBarChart {...args} />

export const HorizontalBarChartStory = Template.bind({})
HorizontalBarChartStory.args = {
  data: {
    labels: ['Page A', 'Page B', 'Page C', 'Page D', 'Page E', 'Page F', 'Page G'],
    datasets: [{ label: 'Ventas', data: [4000, 3000, 2000, 2780, 1890, 2390, 3490] }]
  }
}
export const BarChatStory = () => <BarChat />
