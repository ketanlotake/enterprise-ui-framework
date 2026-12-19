import { test, expect, vi } from 'vitest';
import { resolveApplicationConfiguration } from '#app/tests/configuration-fixture.ts';
import { isValidElement, type ReactElement } from 'react';
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import { AppButton } from '#framework/design-system/index.tsx';
import { lifeUi } from '#app/portal/src/composition/products/life.tsx';
import { healthUi } from '#app/portal/src/composition/products/health.tsx';
import { prepareSections } from '#app/templates/prepare-sections.ts';
import { composeApplicationScreen } from '#app/processes/application/client/entries.server.tsx';
import { screenNext } from '#app/processes/application/definition/rules.ts';
import type { AppContext } from '#app/configuration/scope.ts';
import type { ApplicationEntryConfiguration } from '#app/configuration/snapshot.ts';
import type { WorkflowTransition } from '#app/data-access/index.ts';
import * as dataAccess from '#app/data-access/index.ts';
import {
    TENANTS,
    PRODUCTS,
    resolveTenantPolicy,
    resolveApplicationEntry,
    resolveApplicationScreen,
} from '#app/configuration/index.ts';
vi.mock('server-only', () => ({}));

function bindTestVariant(
    provider: Pick<typeof lifeUi, 'bindVariant'>,
    scope: Pick<AppContext, 'tenantId' | 'productId'>,
    snapshot: Awaited<ReturnType<typeof resolveApplicationConfiguration>>,
) {
    expect(snapshot.scope).toEqual({ tenantId: scope.tenantId, productId: scope.productId });
    const screen = snapshot.composition.A101;
    return provider.bindVariant(
        scope,
        snapshot.policy,
        Object.fromEntries(
            Object.entries(snapshot.components).filter(([id]) => id.startsWith('A101.')),
        ),
        screen.find((section) => section.id === 'coverage')?.renderer,
    );
}
/** What the server action returns for a destination: its view and only its next-screen lists. */
function screenResult(destination: Parameters<typeof composeApplicationScreen>[0]) {
    return {
        view: composeApplicationScreen(destination),
        next: screenNext(destination.screenActions),
    };
}
function composedProps(configuration: ApplicationEntryConfiguration) {
    return {
        next: screenNext(configuration.screen.screenActions),
        presentation: {
            title: configuration.policy.title,
            coverageOptions: configuration.policy.coverageOptions,
            employerRequired: configuration.policy.employerRequired,
            submitLabel: configuration.policy.submitLabel,
        },
        initialView: composeApplicationScreen(configuration.screen),
        transitionAction: async (_input: WorkflowTransition): Promise<unknown> => {
            throw Error('Unexpected transition');
        },
    };
}
test('accessible design-system button', () => {
    render(<AppButton>Continue</AppButton>);
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
});
for (const tenantId of TENANTS)
    for (const productId of PRODUCTS) {
        test(`${tenantId}/${productId} component and schema resolve together`, async () => {
            const host = productId === 'life' ? lifeUi : healthUi;
            const ctx = { tenantId, productId };
            const config = await resolveApplicationConfiguration(ctx);
            const variant = bindTestVariant(host, ctx, config);
            const policy = resolveTenantPolicy(tenantId, productId);
            expect(variant).not.toBe(bindTestVariant(host, ctx, config));
            expect(Boolean(variant.Extra)).toBe(policy.employerRequired);
            const body = {
                name: 'Example',
                email: 'a@example.test',
                address: 'Tokyo',
                insuredPersonName: 'Insured',
                agentCode: 'AG01',
                coverage: policy.coverageOptions[0]!,
                payment: 'monthly',
                employer: 'Example',
                ...(productId === 'life'
                    ? {
                          lifeDesign: {
                              referenceDate: '2026-12-10',
                              course: 'optional',
                              currency: 'JPY',
                              guaranteePeriod: '10',
                              rider: 'none',
                              premiumMethod: 'direct',
                              singlePremium: '1000000',
                          },
                      }
                    : {}),
            };
            expect(variant.schema.safeParse(body).success).toBe(true);
            const { lifeDesign: unusedDesign, ...withoutDesign } = body;
            expect(Boolean(unusedDesign)).toBe(productId === 'life');
            expect(variant.schema.safeParse(withoutDesign).success).toBe(productId !== 'life');
            expect(Boolean(variant.design?.input)).toBe(
                config.composition.A101.some((s) => s.id === 'section.productFields'),
            );
            expect(Boolean(variant.design?.review)).toBe(
                config.composition.A102.some((s) => s.id === 'section.productDesign'),
            );
            expect(variant.schema.safeParse({ ...body, coverage: 'invalid' }).success).toBe(false);
            expect(variant.schema.safeParse({ ...body, employer: '' }).success).toBe(
                !policy.employerRequired,
            );
        });
    }

test('two mounted screens do not share mutable form state', { timeout: 25_000 }, async () => {
    const Host = lifeUi.ProductUiProvider;
    const ctx = {
        tenantId: 'alpha',
        productId: 'life',
        userId: 'alice',
        locale: 'en',
        permissions: ['application:create'],
    } as const;
    const workspace = { ...ctx, permissions: [...ctx.permissions] };
    const first = composedProps(await resolveApplicationEntry(workspace));
    const second = composedProps(await resolveApplicationEntry(workspace));
    render(
        <>
            <div data-testid="a">
                <Host ctx={workspace} {...first} />
            </div>
            <div data-testid="b">
                <Host ctx={workspace} {...second} />
            </div>
        </>,
    );
    const a = await within(screen.getByTestId('a')).findByLabelText(/Full name/);
    const b = await within(screen.getByTestId('b')).findByLabelText(/Full name/);
    const firstForm = within(screen.getByTestId('a'));
    const secondForm = within(screen.getByTestId('b'));
    for (const form of [firstForm, secondForm])
        fireEvent.click(form.getByRole('button', { name: 'Insured Person Information' }));
    const copy = firstForm.getByRole('button', { name: 'Use contractor name' });
    expect(copy).toBeDisabled();
    fireEvent.change(a, { target: { value: 'Independent name' } });
    expect(a).toHaveValue('Independent name');
    expect(b).toHaveValue('');
    expect(copy).toBeEnabled();
    fireEvent.click(copy);
    await waitFor(() =>
        expect(firstForm.getByLabelText(/Insured person name/)).toHaveValue('Independent name'),
    );
    expect(secondForm.getByLabelText(/Insured person name/)).toHaveValue('');
    expect(secondForm.getByRole('button', { name: 'Use contractor name' })).toBeDisabled();
    fireEvent.change(a, { target: { value: 'Updated name' } });
    // Distinct insured people remain editable: copying is explicit, not a permanent link.
    expect(firstForm.getByLabelText(/Insured person name/)).toHaveValue('Independent name');
    fireEvent.click(copy);
    await waitFor(() =>
        expect(firstForm.getByLabelText(/Insured person name/)).toHaveValue('Updated name'),
    );
});

test('equivalent branch variants are independent; specific component override remains distinct', async () => {
    expect(
        bindTestVariant(
            lifeUi,
            { tenantId: 'delta-01', productId: 'life' },
            await resolveApplicationConfiguration({ tenantId: 'delta-01', productId: 'life' }),
        ),
    ).not.toBe(
        bindTestVariant(
            lifeUi,
            { tenantId: 'delta-02', productId: 'life' },
            await resolveApplicationConfiguration({ tenantId: 'delta-02', productId: 'life' }),
        ),
    );
    expect(
        bindTestVariant(
            healthUi,
            { tenantId: 'delta-20', productId: 'health' },
            await resolveApplicationConfiguration({ tenantId: 'delta-20', productId: 'health' }),
        ).Coverage,
    ).not.toBe(
        bindTestVariant(
            healthUi,
            { tenantId: 'delta-21', productId: 'health' },
            await resolveApplicationConfiguration({ tenantId: 'delta-21', productId: 'health' }),
        ).Coverage,
    );
});

// Full multi-screen interaction test; allow for shared CI runner contention.
test(
    'committed review/edit retains draft; conditional BACK returns to registration or completion',
    { timeout: 25_000 },
    async () => {
        const Host = lifeUi.ProductUiProvider;
        const ctx = {
            tenantId: 'alpha',
            productId: 'life',
            userId: 'alice',
            locale: 'en',
            permissions: ['application:create'],
        } as const;
        const calculatePremium = vi.fn().mockResolvedValue({
            insuredAmount: 15000000,
            premiumAmount: 1000000,
            currency: 'JPY',
            exchangeRate: null,
            crossRate: null,
            accumulationRate: 3.5,
        });
        let savedModel: dataAccess.ApplicationInput | undefined;
        let submitted = false;
        const transitionAction = vi
            .fn<(input: WorkflowTransition) => Promise<unknown>>()
            .mockResolvedValueOnce({ rejected: true })
            .mockRejectedValueOnce(Error('Persistence failed'))
            .mockImplementationOnce(async (request) => ({
                workflowId: request.workflowId,
                version: request.version + 1,
                screenId: 'A103', // Known screen, but not eligible for registration NEXT.
                receiptId: 'unexpected',
                model: request.data,
                ...screenResult(await resolveApplicationScreen(ctx, 'A103')),
            }))
            .mockImplementation(async (request) => {
                if (request.data) savedModel = request.data;
                if (request.action === 'SUBMIT') submitted = true;
                // BACK returns to registration before submission and to the receipt after it.
                const screenId =
                    request.action === 'BACK'
                        ? submitted
                            ? 'A103'
                            : 'A101'
                        : request.action === 'SUBMIT'
                          ? 'A103'
                          : 'A102';
                const receiptId = submitted ? 'receipt-1' : undefined;
                const destination = await resolveApplicationScreen(ctx, screenId);
                return {
                    workflowId: request.workflowId,
                    version: request.version + 1,
                    screenId,
                    receiptId,
                    model: savedModel,
                    ...screenResult(destination),
                };
            });
        render(
            <Host
                ctx={{ ...ctx, permissions: [...ctx.permissions] }}
                {...composedProps(await resolveApplicationEntry(ctx))}
                transitionAction={transitionAction}
                calculatePremium={calculatePremium}
            />,
        );
        expect(
            (await screen.findByRole('heading', { name: 'Information Registration' })).closest(
                '[data-screen-id]',
            ),
        ).toHaveAttribute('data-screen-id', 'A101');
        const initialPolicy = screen.getByRole('region', { name: 'Policy', exact: true });
        expect(within(initialPolicy).getAllByText('—')).toHaveLength(5);
        expect(calculatePremium).not.toHaveBeenCalled();
        fireEvent.change(screen.getByLabelText(/Full name/), {
            target: { value: 'Customer A' },
        });
        fireEvent.change(screen.getByLabelText(/Email/), {
            target: { value: 'a@example.test' },
        });
        fireEvent.change(screen.getByLabelText(/Address/), { target: { value: 'Tokyo' } });
        fireEvent.click(screen.getByRole('button', { name: 'Insured Person Information' }));
        fireEvent.click(screen.getByRole('button', { name: 'Use contractor name' }));
        await waitFor(() =>
            expect(screen.getByLabelText(/Insured person name/)).toHaveValue('Customer A'),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Agent Information' }));
        fireEvent.change(screen.getByLabelText(/Agent code/), { target: { value: 'AG01' } });
        fireEvent.mouseDown(screen.getByRole('combobox', { name: /Coverage/ }));
        fireEvent.click(await screen.findByRole('option', { name: '¥20 million' }));
        fireEvent.change(screen.getByLabelText(/Premium effective date/), {
            target: { value: '2026-12-10' },
        });
        for (const option of [
            'Optional receipt course',
            'Japanese yen (JPY)',
            '10 years — rate reset',
            'No rider — selected currency',
            'Enter premium directly',
        ]) {
            fireEvent.click(screen.getByRole('radio', { name: option, exact: true }));
        }
        fireEvent.change(screen.getByLabelText(/Single-payment premium/), {
            target: { value: '1000000' },
        });
        const calculateButton = screen.getByRole('button', {
            name: 'Calculate premium',
            exact: true,
        });
        calculatePremium.mockResolvedValueOnce({ insuredAmount: 'invalid' });
        fireEvent.click(calculateButton);
        expect(
            await within(initialPolicy).findByText(/Calculation could not be completed/),
        ).toBeVisible();
        expect(within(initialPolicy).getAllByText('—')).toHaveLength(5);
        fireEvent.click(calculateButton);
        expect(await within(initialPolicy).findByText('¥15,000,000')).toBeVisible();
        expect(screen.getByRole('button', { name: 'Recalculate premium' })).toBeEnabled();
        fireEvent.click(screen.getByRole('button', { name: /Next: Confirmation/ }));
        expect(
            await screen.findByText('Could not complete the action. Please try again.'),
        ).toBeVisible();
        expect(screen.getByRole('heading', { name: 'Information Registration' })).toBeVisible();
        expect(screen.getByLabelText(/Full name/)).toHaveValue('Customer A');
        expect(screen.queryByRole('button', { name: 'Retry saved operation' })).toBeNull();
        fireEvent.change(screen.getByLabelText(/Full name/), {
            target: { value: 'Corrected Customer A' },
        });
        await waitFor(() => expect(within(initialPolicy).getAllByText('—')).toHaveLength(5));
        expect(screen.queryByRole('button', { name: 'Recalculate premium' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Calculate premium', exact: true }));
        expect(await within(initialPolicy).findByText('¥15,000,000')).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: /Next: Confirmation/ }));
        const retry = await screen.findByRole('button', { name: 'Retry saved operation' });
        expect(screen.getByLabelText(/Full name/)).toHaveValue('Corrected Customer A');
        expect(screen.getByLabelText(/Full name/).closest('[inert]')).not.toBeNull();
        fireEvent.click(retry);
        await waitFor(() => expect(transitionAction).toHaveBeenCalledTimes(3));
        await waitFor(() => expect(retry).toBeEnabled());
        expect(screen.getByRole('heading', { name: 'Information Registration' })).toBeVisible();
        expect(screen.getByLabelText(/Full name/).closest('[inert]')).not.toBeNull();
        fireEvent.click(retry);
        const heading = await screen.findByRole('heading', {
            name: 'Confirm Your Information',
        });
        expect(heading.closest('[data-screen-id]')).toHaveAttribute('data-screen-id', 'A102');
        expect(screen.getByText('1000000 JPY')).toBeVisible();
        const confirmedPolicy = screen.getByRole('region', { name: 'Policy summary' });
        expect(within(confirmedPolicy).getByText('¥15,000,000')).toBeVisible();
        expect(calculatePremium).toHaveBeenCalledTimes(3);
        expect(screen.getByRole('button', { name: 'Submit application' })).toBeDisabled();
        expect(transitionAction).toHaveBeenCalledTimes(4);
        expect(transitionAction.mock.calls[2][0]).toEqual(transitionAction.mock.calls[1][0]);
        expect(transitionAction.mock.calls[3][0]).toEqual(transitionAction.mock.calls[1][0]);
        expect(transitionAction.mock.calls[3][0]).not.toHaveProperty('screenId');
        expect(transitionAction.mock.calls[3][0].data?.insuredPersonName).toBe('Customer A');
        fireEvent.click(screen.getByRole('button', { name: 'Edit Contractor Information' }));
        await waitFor(() =>
            expect(screen.getByLabelText(/Full name/)).toHaveValue('Corrected Customer A'),
        );
        expect(transitionAction).toHaveBeenCalledTimes(5);
        expect(screen.getByLabelText(/Address/)).toHaveValue('Tokyo');
        expect(screen.getByLabelText(/Single-payment premium/)).toHaveValue('1000000');
        expect(transitionAction.mock.calls[4][0]).toMatchObject({
            action: 'BACK',
            requestedScreenId: 'A101',
        });
        fireEvent.click(screen.getByRole('button', { name: /Next: Confirmation/ }));
        await screen.findByRole('heading', { name: 'Confirm Your Information' });
        fireEvent.click(screen.getByRole('checkbox', { name: /I confirm/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Submit application' }));
        await screen.findByRole('heading', { name: 'Application confirmed.' });
        fireEvent.click(screen.getByRole('button', { name: /View application details/ }));
        await screen.findByRole('heading', { name: 'Application Details' });
        fireEvent.click(screen.getByRole('button', { name: 'Back to completion' }));
        await screen.findByRole('heading', { name: 'Application confirmed.' });
        expect(transitionAction.mock.calls[8][0]).toMatchObject({
            action: 'BACK',
            requestedScreenId: 'A103',
        });
    },
);

test('resume committed registration model and confirmation independently without another write', async () => {
    const workspace: AppContext = {
        tenantId: 'beta',
        productId: 'health',
        userId: 'alice',
        locale: 'en',
        permissions: ['application:create'],
    };
    const model: dataAccess.ApplicationInput = {
        name: 'Previously saved customer',
        email: 'saved@example.test',
        address: 'Tokyo',
        insuredPersonName: 'Insured',
        agentCode: 'AG001',
        coverage: 'premium',
        employer: 'Example Inc',
        payment: 'annual',
    };
    const workflowId = '36a18302-2be2-4d3e-99d3-7a0b62f07c15';
    const Host = healthUi.ProductUiProvider;
    const transitionAction = vi.fn().mockImplementation(async (request: WorkflowTransition) => ({
        workflowId,
        version: request.version + 1,
        screenId: 'A101',
        model,
        ...screenResult(await resolveApplicationScreen(workspace, 'A101')),
    }));
    const entry = await resolveApplicationEntry(workspace);
    const registration = render(
        <Host
            ctx={workspace}
            {...composedProps(entry)}
            initialCheckpoint={{ workflowId, version: 2, screenId: 'A101', model }}
            transitionAction={transitionAction}
        />,
    );
    expect(await screen.findByLabelText(/Full name/)).toHaveValue(model.name);
    expect(screen.getByLabelText(/Email/)).toHaveValue(model.email);
    expect(transitionAction).not.toHaveBeenCalled();
    registration.unmount();
    const confirmation = await resolveApplicationScreen(workspace, 'A102');
    render(
        <Host
            ctx={workspace}
            {...composedProps(entry)}
            initialCheckpoint={{ workflowId, version: 3, screenId: 'A102', model }}
            next={screenNext(confirmation.screenActions)}
            initialView={composeApplicationScreen({
                ...confirmation,
                rules: {
                    ...confirmation.rules,
                    sharedPresentation: {
                        ids: ['shared.progress'],
                        optionalVisibility: ['shared.progress'],
                        rules: [
                            {
                                when: {
                                    all: [
                                        {
                                            path: 'componentData.confirmationAccepted',
                                            operator: 'equals',
                                            value: true,
                                        },
                                        {
                                            path: 'committedModel.payment',
                                            operator: 'equals',
                                            value: 'annual',
                                        },
                                    ],
                                },
                                components: {
                                    'shared.progress': { label: 'Confirmed review progress' },
                                },
                            },
                        ],
                    },
                },
            })}
            transitionAction={transitionAction}
        />,
    );
    expect(await screen.findByText(model.name, { exact: true })).toBeVisible();
    expect(screen.getByRole('list', { name: 'Application progress' })).toBeVisible();
    expect(screen.getByText(/Review the annual payment frequency/)).toBeVisible();
    fireEvent.click(screen.getByRole('checkbox', { name: /I confirm/i }));
    expect(await screen.findByRole('list', { name: 'Confirmed review progress' })).toBeVisible();
    expect(transitionAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Contractor Information' }));
    expect(await screen.findByLabelText(/Full name/)).toHaveValue(model.name);
    expect(transitionAction).toHaveBeenCalledWith(
        expect.objectContaining({ workflowId, version: 3, action: 'BACK' }),
    );
});

test('sub-tenant renders registered currency radio and inherited agent label', async () => {
    const Host = lifeUi.ProductUiProvider;
    render(
        <Host
            ctx={{
                tenantId: 'delta-12',
                productId: 'life',
                userId: 'alice',
                locale: 'en',
                permissions: ['application:create'],
            }}
            {...composedProps(
                await resolveApplicationEntry({
                    tenantId: 'delta-12',
                    productId: 'life',
                }),
            )}
        />,
    );
    await screen.findByRole('heading', { name: 'Information Registration' });
    expect(screen.getByRole('tab', { name: 'Contractor Information' })).toBeVisible();
    expect(screen.queryByLabelText(/Premium effective date/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Policy Design' }));
    expect(screen.getByRole('heading', { name: 'Policy Design' })).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Australian dollar (AUD)' })).toBeChecked();
    expect(screen.getByLabelText(/Cross rate \(1 AUD/)).toBeVisible();
    fireEvent.click(screen.getByRole('radio', { name: 'Japanese yen (JPY)' }));
    expect(screen.queryByLabelText(/Cross rate \(1 AUD/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Australian dollar (AUD)' }));
    expect(screen.getByLabelText(/Cross rate \(1 AUD/)).toBeVisible();
    fireEvent.click(screen.getByRole('tab', { name: 'Agent Information' }));
    expect(screen.getByLabelText(/Advisor code/)).toBeVisible();
});

test('tabbed template preserves inputs and reveals mandatory coverage on invalid review', async () => {
    const Host = lifeUi.ProductUiProvider;
    render(
        <Host
            ctx={{
                tenantId: 'delta-12',
                productId: 'life',
                userId: 'alice',
                locale: 'en',
                permissions: ['application:create'],
            }}
            {...composedProps(
                await resolveApplicationEntry({
                    tenantId: 'delta-12',
                    productId: 'life',
                }),
            )}
        />,
    );
    await screen.findByRole('heading', { name: 'Information Registration' });
    expect(
        screen
            .getByRole('heading', { name: 'Information Registration' })
            .closest('[data-screen-template]'),
    ).toHaveAttribute('data-screen-template', 'registration-tabbed');
    fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: 'Retained draft' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Coverage' }));
    await screen.findByRole('heading', { name: 'Information Registration' });
    expect(screen.getByRole('combobox', { name: /Coverage/ })).toBeVisible();
    fireEvent.click(screen.getByRole('tab', { name: 'Contractor Information' }));
    expect(screen.getByLabelText(/Full name/)).toHaveValue('Retained draft');
    fireEvent.click(screen.getByRole('button', { name: /Next: Confirmation/ }));
    await waitFor(() => expect(screen.getByText(/Please complete or correct/)).toBeVisible());
    expect(screen.getByRole('combobox', { name: /Coverage/ })).toBeVisible();
    expect(screen.getByLabelText(/Full name/)).toHaveValue('Retained draft');
});

import { basicTemplateIds, registeredTemplateIds } from '#app/templates/index.tsx';
import { templateDefinitions } from '#app/configuration/index.ts';
test('every scoped template has a workspace renderer and only intentionally reusable patterns may be unbound', () => {
    const declared = new Set<string>(Object.values(templateDefinitions).flatMap((x) => [...x.ids]));
    expect([...declared].sort()).toEqual([
        'completion-centered',
        'completion-wide',
        'confirmation-single-column',
        'confirmation-tabbed',
        'confirmation-two-column',
        'dashboard-compact',
        'dashboard-standard',
        'registration-single-column',
        'registration-tabbed',
        'registration-two-column',
        'search-side-filter',
        'search-stacked',
    ]);
    const reusable = new Set<string>(Object.values(basicTemplateIds));
    expect([...registeredTemplateIds].sort()).toEqual(
        [...new Set([...declared, ...reusable])].sort(),
    );
});

test('reference Life design uses scoped radio choices and contextual monetary controls', async () => {
    const Host = lifeUi.ProductUiProvider;
    const ctx = {
        tenantId: 'alpha',
        productId: 'life',
        userId: 'alice',
        locale: 'en',
        permissions: ['application:create'],
    } as const;
    render(
        <Host
            ctx={{ ...ctx, permissions: [...ctx.permissions] }}
            {...composedProps(await resolveApplicationEntry(ctx))}
        />,
    );
    await screen.findByRole('heading', { name: 'Information Registration' });
    expect(screen.getByLabelText(/Premium effective date/)).toBeVisible();
    expect(
        screen.queryByRole('radio', { name: 'Australian dollar (AUD)' }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Single-payment premium/)).toBeDisabled();
    expect(screen.getByLabelText(/Foreign exchange rate/)).toBeDisabled();
    expect(screen.getByLabelText(/Number of receipt installments/)).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: 'Regular payment course', exact: true }));
    fireEvent.click(screen.getByRole('radio', { name: 'US dollar (USD)', exact: true }));
    fireEvent.click(screen.getByRole('radio', { name: 'Enter premium directly', exact: true }));
    expect(screen.getByLabelText(/Single-payment premium/)).toBeEnabled();
    expect(screen.getByLabelText(/Foreign exchange rate/)).toBeEnabled();
    expect(screen.queryByLabelText(/Cross rate \(1 AUD/)).not.toBeInTheDocument();
    expect(screen.getByText(/USD 400,000/)).toBeVisible();
    expect(screen.getByLabelText(/Number of receipt installments/)).toBeEnabled();
    fireEvent.click(screen.getByRole('radio', { name: 'Japanese yen (JPY)', exact: true }));
    expect(screen.getByLabelText(/Foreign exchange rate/)).toBeDisabled();
    expect(screen.queryByText(/USD 400,000/)).not.toBeInTheDocument();
    fireEvent.click(
        screen.getByRole('radio', {
            name: 'Calculate premium from desired amount per payment',
            exact: true,
        }),
    );
    expect(screen.getByLabelText(/Single-payment premium/)).toBeDisabled();
    expect(screen.getByLabelText(/Desired amount per payment/)).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Calculate premium', exact: true })).toBeDisabled();
});

import { createProductUiProvider } from '#app/portal/src/composition/products/product-ui-provider.tsx';
import {
    ReviewPanel,
    ReviewSectionProvider,
} from '#app/screens/application/A102-confirmation/client/composition.tsx';
import { defaults } from '#app/processes/application/model.tsx';
test('a common panel can receive paired input and review extensions without replacing its fields', async () => {
    const host = createProductUiProvider({
        id: 'health',
        title: 'Example',
        coverageTitle: 'Coverage',
        coverageLabel: (value) => value,
        panelExtensions: (scope) =>
            scope.tenantId === 'alpha'
                ? {
                      contractor: {
                          Fields: () => <span>Additional contractor detail</span>,
                          reviewRows: (data) => [['Extra detail', data.name]],
                      },
                  }
                : {},
    });
    const ctx = {
        tenantId: 'alpha',
        productId: 'health',
        userId: 'alice',
        locale: 'en',
        permissions: ['application:create'],
    } as const;
    const configuration = await resolveApplicationConfiguration(ctx);
    const variant = bindTestVariant(host, ctx, configuration);
    const otherScope = { tenantId: 'beta', productId: 'health' } as const;
    const otherVariant = bindTestVariant(
        host,
        otherScope,
        await resolveApplicationConfiguration(otherScope),
    );
    expect(otherVariant.panelExtensions?.contractor).toBeUndefined();
    expect(variant.panelExtensions?.contractor).toBeDefined();
    const Host = host.ProductUiProvider;
    const result = render(
        <Host
            ctx={{ ...ctx, permissions: [...ctx.permissions] }}
            {...composedProps(await resolveApplicationEntry(ctx))}
        />,
    );
    await screen.findByRole('heading', { name: 'Information Registration' });
    expect(screen.getByLabelText(/Full name/)).toBeInTheDocument();
    expect(screen.getByText('Additional contractor detail')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Coverage/ })).toBeInTheDocument();
    result.unmount();
    render(
        <ReviewSectionProvider
            value={{ variant, data: { ...defaults, name: 'Example customer' }, pending: false }}
        >
            <ReviewPanel panel="contractor" />
        </ReviewSectionProvider>,
    );
    expect(screen.getByText('Extra detail')).toBeInTheDocument();
    expect(screen.getAllByText('Example customer')).toHaveLength(2);
});

import { CustomerSearchScreen } from '#app/screens/customer/A105-customer-search/client/screen.tsx';
import { customerSearchPresentation } from '#app/screens/customer/A105-customer-search/client/rules.ts';
import { confirmationDefinition } from '#app/screens/application/A102-confirmation/client/screen.tsx';
import { resolvePageConfiguration } from '#app/configuration/index.ts';
import { assertComponentId } from '#app/configuration/catalogue/component-ids.ts';
test('dynamic presentation targets declared screen-local component ids', () => {
    for (const id of customerSearchPresentation.ids) assertComponentId('A105.' + id);
    for (const id of confirmationDefinition.presentation?.ids ?? [])
        assertComponentId('A102.' + id);
});
test('customer START, refresh and retry drive scoped UI without stale dynamic patch', async () => {
    const ctx = {
        tenantId: 'delta-12',
        productId: 'life',
        userId: 'alice',
        locale: 'en',
        permissions: ['customer:read'],
    } as const;
    const workspace = { ...ctx, permissions: [...ctx.permissions] };
    // Integration at the typed service boundary; HTTP behavior is covered by api.vitest.ts.
    const customerSpy = vi
        .spyOn(dataAccess, 'getCustomers')
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([
            { id: 'one', name: 'Refreshed customer', email: 'one@example.test' },
        ])
        .mockRejectedValueOnce(new dataAccess.ApiError(503))
        .mockResolvedValueOnce([
            { id: 'two', name: 'Recovered customer', email: 'two@example.test' },
        ]);
    try {
        render(
            <CustomerSearchScreen
                ctx={workspace}
                configuration={await resolvePageConfiguration(workspace, 'A105')}
            />,
        );
        const initialFilter = await screen.findByLabelText('Search policyholders');
        expect(initialFilter).toBeDisabled();
        expect(initialFilter.closest('[data-screen-template]')).toHaveAttribute(
            'data-screen-template',
            'search-stacked',
        );
        expect(screen.queryByRole('table', { name: 'Customers' })).toBeNull();
        expect(screen.getByText('No customers found.')).toBeVisible();
        expect(
            screen.getByText('No policyholders are currently available. Refresh to check again.'),
        ).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Refresh customers' }));
        expect(await screen.findByText('Refreshed customer')).toBeVisible();
        const filter = screen.getByLabelText('Search policyholders');
        expect(filter.closest('[data-screen-template]')).toHaveAttribute(
            'data-screen-template',
            'search-side-filter',
        );
        const table = screen.getByRole('table', { name: 'Customers' });
        expect(within(table).getByRole('columnheader', { name: 'Name' })).toBeVisible();
        expect(within(table).getByRole('columnheader', { name: 'Email' })).toBeVisible();
        expect(within(table).getByText('one@example.test')).toBeVisible();
        expect(filter).toBeEnabled();
        expect(
            screen.queryByText('No policyholders are currently available. Refresh to check again.'),
        ).toBeNull();
        expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
        fireEvent.change(filter, { target: { value: 'Refreshed' } });
        expect(within(table).getByText('Refreshed customer')).toBeVisible();
        fireEvent.change(filter, { target: { value: 'no match' } });
        expect(within(table).getByText('No customers found.')).toBeVisible();
        expect(screen.getByRole('button', { name: 'Clear search' })).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
        expect(filter).toHaveValue('');
        expect(within(table).getByText('Refreshed customer')).toBeVisible();
        expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
        expect(customerSpy).toHaveBeenCalledTimes(2);
        fireEvent.click(screen.getByRole('button', { name: 'Refresh customers' }));
        expect(
            await screen.findByText('Could not refresh customers. Refresh to retry.'),
        ).toBeVisible();
        expect(filter).toBeEnabled();
        expect(
            screen.queryByText('No policyholders are currently available. Refresh to check again.'),
        ).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Refresh customers' }));
        expect(await screen.findByText('Recovered customer')).toBeVisible();
        expect(screen.queryByText('Could not refresh customers. Refresh to retry.')).toBeNull();
        expect(customerSpy).toHaveBeenCalledTimes(4);
        expect(customerSpy).toHaveBeenLastCalledWith(
            { tenantId: 'delta-12', productId: 'life' },
            expect.anything(),
        );
    } finally {
        customerSpy.mockRestore();
    }
});

test('registration transports serializable component descriptors for client composition', async () => {
    const configuration = await resolveApplicationEntry({
        tenantId: 'delta-12',
        productId: 'life',
    });
    const view = composeApplicationScreen(configuration.screen);
    expect(isValidElement(view)).toBe(true);
    expect(view.props).not.toHaveProperty('screen');
    expect(view.props).not.toHaveProperty('composition');
    expect(view.props).not.toHaveProperty('components');
    // Same descriptors, minus the next-screen lists that travel once as the workflow's `next`.
    expect(view.props.configuration.commonComponents).toBe(configuration.screen.commonComponents);
    expect(view.props.configuration.screenActions.NEXT).not.toHaveProperty('next');
    expect(view.props.configuration.sharedComponents).toEqual([
        { id: 'shared.progress', renderer: 'workflow.progress' },
    ]);
    const entry = view.props.children as ReactElement<{
        configuration: {
            commonComponents: readonly { id: string }[];
            dynamicComponents: readonly { id: string }[];
            rules: unknown;
            screenActions: unknown;
        };
    }>;
    const definition = entry.props.configuration;
    expect(definition.commonComponents.map(({ id }) => id)).toEqual([
        'section.contractor',
        'section.insured',
        'section.agent',
        'section.payment',
    ]);
    expect(definition.dynamicComponents.map(({ id }) => id)).toEqual([
        'section.productFields',
        'coverage',
    ]);
    expect(JSON.parse(JSON.stringify(definition))).toEqual(definition);
    expect(definition).toBe(view.props.configuration);
    expect(definition.rules).toBeDefined();
    expect(definition.screenActions).toHaveProperty('NEXT.handler', 'validateAndContinue');
});

test('shared progress rules resolve from live registration model and workflow facts without changing screen content', async () => {
    const Host = healthUi.ProductUiProvider;
    const ctx = {
        tenantId: 'beta',
        productId: 'health',
        userId: 'alice',
        locale: 'en',
        permissions: ['application:create'],
    } as const;
    const configuration = await resolveApplicationEntry(ctx);
    const initialView = composeApplicationScreen({
        ...configuration.screen,
        rules: {
            ...configuration.screen.rules,
            sharedPresentation: {
                ids: ['shared.progress'],
                optionalVisibility: ['shared.progress'],
                rules: [
                    {
                        when: {
                            all: [
                                {
                                    path: 'model.email',
                                    operator: 'equals',
                                    value: 'test@example.test',
                                },
                                {
                                    path: 'workflow.step',
                                    operator: 'equals',
                                    value: 'registration',
                                },
                                {
                                    path: 'backend.calculationStatus',
                                    operator: 'equals',
                                    value: 'idle',
                                },
                            ],
                        },
                        components: {
                            'shared.progress': { label: 'Updated application progress' },
                        },
                    },
                ],
            },
        },
    });
    render(
        <Host
            ctx={{ ...ctx, permissions: [...ctx.permissions] }}
            {...composedProps(configuration)}
            initialView={initialView}
        />,
    );
    expect(await screen.findByRole('list', { name: 'Application progress' })).toBeVisible();
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'test@example.test' } });
    expect(await screen.findByRole('list', { name: 'Updated application progress' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Information Registration' })).toBeVisible();
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: '' } });
    expect(await screen.findByRole('list', { name: 'Application progress' })).toBeVisible();
});

test('section preparation preserves source arrays and renders a dedicated slot separately', async () => {
    const { screen } = await resolveApplicationEntry({ tenantId: 'alpha', productId: 'life' });
    const commonComponents = Object.freeze([
        { id: 'last', position: 4 },
        { id: 'first', position: 1 },
    ]);
    const dynamicComponents = Object.freeze([
        { id: 'middle', position: 2, presentation: { label: 'Custom title' } },
        { id: 'aside', position: 3 },
    ]);
    const renderSection = vi.fn(({ id }: { id: string }) => ({ id, label: id, node: null }));
    const sections = prepareSections(
        {
            commonComponents,
            dynamicComponents,
            template: { ...screen.template, sectionOrder: ['last'] },
        },
        'aside',
        renderSection,
    );
    expect(renderSection.mock.calls.map(([slot]) => slot.id)).toEqual(['first', 'middle', 'last']);
    expect(sections.map((section) => section.label)).toEqual(['last', 'first', 'Custom title']);
});

test('an inherited key cannot select a workflow entry', async () => {
    const { screen } = await resolveApplicationEntry({ tenantId: 'alpha', productId: 'life' });
    expect(() =>
        composeApplicationScreen({
            ...screen,
            screenId: 'constructor',
        } as unknown as typeof screen),
    ).toThrow('Unknown application screen');
});

test('the composed view leaves out next-screen lists; the workflow receives them once', async () => {
    const ctx = { tenantId: 'alpha', productId: 'life' } as const;
    const screen = await resolveApplicationScreen(ctx, 'A102');
    const view = composeApplicationScreen(screen) as ReactElement<{
        configuration: { screenActions: Record<string, { next?: unknown }> };
    }>;
    for (const action of Object.values(view.props.configuration.screenActions))
        expect(action).not.toHaveProperty('next');
    expect(screenNext(screen.screenActions)).toHaveProperty('BACK');
});
