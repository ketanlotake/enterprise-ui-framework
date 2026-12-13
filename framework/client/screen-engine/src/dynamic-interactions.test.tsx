import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { DynamicInteractionExample } from './dynamic-interactions.stories';

test('validated lookup updates field options and branches through an optional local screen', async () => {
    render(<DynamicInteractionExample />);
    fireEvent.change(screen.getByLabelText('Lookup code'), { target: { value: 'extra' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run lookup' }));
    await waitFor(() => expect(screen.getByLabelText('Available choice')).toHaveValue('extended'));
    expect(screen.queryByRole('option', { name: 'standard' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: 'Additional information' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Value does not meet configured requirements')).toBeVisible();
    fireEvent.change(screen.getByLabelText('Reference'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Selected: extended')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Reference')).toHaveValue('abc');
});

test('changing dependencies invalidates results; mapped errors and unavailable reads stay local', async () => {
    render(<DynamicInteractionExample />);
    const code = screen.getByLabelText('Lookup code');
    fireEvent.change(code, { target: { value: 'normal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run lookup' }));
    await waitFor(() => expect(screen.getByLabelText('Available choice')).toHaveValue('standard'));
    fireEvent.change(code, { target: { value: 'invalid' } });
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Run lookup' }));
    expect(await screen.findByText('Use a valid lookup code.')).toBeVisible();
    fireEvent.change(code, { target: { value: 'offline' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run lookup' }));
    expect(await screen.findByText('Lookup unavailable. Retry.')).toBeVisible();
    expect(code).toBeEnabled();
});
