// Input: Storybook args and AppButton component.
// Flow: Declare the component story and example props.
// Output: Interactive button documentation stories.

import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppButton, DesignProvider } from './index';
const meta = {
    title: 'Design system/AppButton',
    component: AppButton,
    decorators: [
        (Story) => (
            <DesignProvider brand={{ name: 'Alpha', primary: '#2453a6', radius: 8 }}>
                <Story />
            </DesignProvider>
        ),
    ],
} satisfies Meta<typeof AppButton>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Primary: Story = { args: { children: 'Continue' } };
export const Disabled: Story = { args: { children: 'Continue', disabled: true } };
