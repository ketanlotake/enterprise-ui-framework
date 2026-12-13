'use client';
// Input: Life coverage choices, form values and product-design configuration.
// Flow: Render life coverage/design fields; build review rows; check product validation rules.
// Output: Life product inputs, defaults, labels, review summary and field issues.

import type { ReactNode } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { MenuItem, Stack, Typography, Box, InputAdornment } from '@mui/material';
import {
    AppField,
    AppButton,
    useScreenConfiguration,
    useComponentPresentation,
    ConfiguredOrder,
} from '@company/design-system';
import { WorkflowSection } from '@company/screen-templates';
import { configuredDefaults, type FieldIssue } from '@framework/configuration';
import type { ApplicationInput, LifeDesign } from '@company/data-access';
// Coverage options and form binding.
export const lifeCoverageOptions = ['10m', '20m'] as const;
const labels: Readonly<Record<string, string>> = Object.freeze({
    '10m': '¥10 million',
    '20m': '¥20 million',
});
export const lifeCoverageLabel = (value: string) => labels[value] ?? value;
export function LifeCoverage({
    options = lifeCoverageOptions,
}: { options?: readonly string[] } = {}) {
    const { control } = useFormContext<ApplicationInput>();
    return (
        <Stack spacing={2}>
            <Controller
                name="coverage"
                control={control}
                render={({ field, fieldState }) => (
                    <AppField
                        required
                        select
                        label="Coverage"
                        {...field}
                        error={!!fieldState.error}
                        helperText={fieldState.error?.message}
                    >
                        {options.map((value) => (
                            <MenuItem key={value} value={value}>
                                {lifeCoverageLabel(value)}
                            </MenuItem>
                        ))}
                    </AppField>
                )}
            />
        </Stack>
    );
}

// Product design defaults and supported field choices.
export const lifeDesignDefaults: Readonly<LifeDesign> = Object.freeze({
    referenceDate: '',
    course: '',
    currency: '',
    guaranteePeriod: '',
    rider: '',
    premiumMethod: '',
    accumulationRate: '',
    singlePremium: '',
    exchangeRate: '',
    crossRate: '',
    receiptCurrency: '',
    installments: '',
    desiredPayment: '',
});
const courseOptions = [
    ['regular', 'Regular payment course'],
    ['optional', 'Optional receipt course'],
    ['accumulation', 'Accumulation increase course'],
] as const;
const currencyOptions = [
    ['USD', 'US dollar (USD)'],
    ['AUD', 'Australian dollar (AUD)'],
    ['JPY', 'Japanese yen (JPY)'],
] as const;
const guaranteeOptions = [
    ['5', '5 years — rate reset'],
    ['10', '10 years — rate reset'],
    ['20', '20 years — rate reset'],
    ['lifetime', 'Lifetime — no rate reset'],
] as const;
const riderOptions = [
    ['none', 'No rider — selected currency'],
    ['yen', 'JPY premium payment rider'],
    ['foreign', 'Foreign currency payment rider (different from policy currency)'],
] as const;
const methodOptions = [
    ['direct', 'Enter premium directly'],
    ['desired', 'Calculate premium from desired amount per payment'],
] as const;
const receiptOptions = [
    ['JPY', 'Japanese yen'],
    ['foreign', 'Foreign currency'],
] as const;
type DesignKey = keyof LifeDesign;
type Choice = readonly (readonly [string, string])[];
// Shared helpers for individual design field layout and form controls.
function DesignField({
    name,
    label,
    options,
    required,
    disabled,
    type = 'text',
    hint,
    unit,
    inputMode,
}: {
    name: DesignKey;
    label: string;
    options?: Choice;
    required?: boolean;
    disabled?: boolean;
    type?: string;
    hint?: string;
    unit?: string;
    inputMode?: 'decimal' | 'numeric';
}) {
    const { control } = useFormContext<ApplicationInput>();
    return (
        <Controller
            name={`lifeDesign.${name}`}
            control={control}
            defaultValue=""
            render={({ field, fieldState }) => (
                <AppField
                    {...field}
                    value={field.value ?? ''}
                    label={label}
                    required={required}
                    disabled={disabled}
                    type={type}
                    configurableVisibility={name === 'crossRate' || name === 'accumulationRate'}
                    select={!!options}
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message ?? hint}
                    slotProps={{
                        ...(type === 'date' ? { inputLabel: { shrink: true } } : {}),
                        ...(unit
                            ? {
                                  input: {
                                      endAdornment: (
                                          <InputAdornment position="end">{unit}</InputAdornment>
                                      ),
                                  },
                              }
                            : {}),
                        ...(inputMode ? { htmlInput: { inputMode } } : {}),
                    }}
                >
                    {options?.map(([value, text]) => (
                        <MenuItem key={value} value={value}>
                            {text}
                        </MenuItem>
                    ))}
                </AppField>
            )}
        />
    );
}
function Group({
    title,
    configId,
    children,
}: {
    configId: string;
    title: string;
    children: ReactNode;
}) {
    const config = useComponentPresentation(configId);
    return (
        <WorkflowSection configId={configId} title={title} icon="shield">
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                        xs: 'minmax(0,1fr)',
                        sm: config?.columns === 2 ? 'repeat(2,minmax(0,1fr))' : 'minmax(0,1fr)',
                    },
                    gap: 2,
                    alignItems: 'start',
                }}
            >
                {children}
            </Box>
        </WorkflowSection>
    );
}
/** Each row is an atomic layout item; help and actions never become unrelated grid cells. */
function Row({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
    return <Box sx={{ minWidth: 0, gridColumn: wide ? '1 / -1' : undefined }}>{children}</Box>;
}
function FieldAction({ children, action }: { children: ReactNode; action: ReactNode }) {
    return (
        <Box
            sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1,
                alignItems: 'flex-start',
                minWidth: 0,
                '& > .MuiFormControl-root': { flex: '1 1 220px', minWidth: 0 },
                '& > button': {
                    flex: '0 1 auto',
                    minHeight: 40,
                    maxWidth: '100%',
                    whiteSpace: 'normal',
                },
            }}
        >
            {children}
            {action}
        </Box>
    );
}
// Registration: render the product-specific design input fields.
export function LifeProductDesign() {
    const { control, setValue } = useFormContext<ApplicationInput>();
    const { configuration, screenId } = useScreenConfiguration();
    const [course, currency, premiumMethod, receiptCurrency] = useWatch({
        control,
        name: [
            'lifeDesign.course',
            'lifeDesign.currency',
            'lifeDesign.premiumMethod',
            'lifeDesign.receiptCurrency',
        ],
    });
    const regular = course === 'regular';
    const foreign = !!currency && currency !== 'JPY';
    const desired = premiumMethod === 'desired';
    const direct = premiumMethod === 'direct';
    // The reference shows USD/JPY. A scoped catalogue can explicitly offer AUD (or another supported contract choice).
    const currencyConfig = useComponentPresentation('field.lifeDesign.currency');
    const currencyChoices = currencyOptions.filter(([value]) =>
        currencyConfig?.options
            ? currencyConfig.options.includes(value)
            : value !== 'AUD' || currency === 'AUD',
    );
    const accumulationConfig = useComponentPresentation('field.lifeDesign.accumulationRate');
    const crossConfig = useComponentPresentation('field.lifeDesign.crossRate');
    return (
        <Stack spacing={1.5}>
            <ConfiguredOrder
                items={[
                    {
                        id: 'section.productDesign',
                        node: (
                            <Group configId="section.productDesign" title="Product Design">
                                <Row wide>
                                    <DesignField
                                        name="referenceDate"
                                        label="Premium effective date"
                                        type="date"
                                        required
                                    />
                                </Row>
                                <Row wide>
                                    <DesignField
                                        name="course"
                                        label="Course"
                                        options={courseOptions}
                                        required
                                    />
                                </Row>
                                <Row wide>
                                    <DesignField
                                        name="currency"
                                        label="Policy currency"
                                        options={currencyChoices}
                                        required
                                    />
                                </Row>
                                <Row wide>
                                    <DesignField
                                        name="guaranteePeriod"
                                        label="Interest rate guarantee period"
                                        options={guaranteeOptions}
                                        required
                                    />
                                </Row>
                                <Row wide>
                                    <Stack spacing={1.25} alignItems="flex-start">
                                        <DesignField
                                            name="rider"
                                            label="Premium payment rider"
                                            options={riderOptions}
                                            required
                                        />
                                        <AppButton
                                            configId="action.resetDesign"
                                            configurableVisibility
                                            type="button"
                                            variant="outlined"
                                            onClick={() =>
                                                setValue(
                                                    'lifeDesign',
                                                    configuredDefaults(
                                                        { lifeDesign: { ...lifeDesignDefaults } },
                                                        configuration,
                                                        screenId,
                                                    ).lifeDesign,
                                                    { shouldDirty: true, shouldValidate: true },
                                                )
                                            }
                                        >
                                            Reset product design
                                        </AppButton>
                                    </Stack>
                                </Row>
                            </Group>
                        ),
                    },
                    {
                        id: 'section.premium',
                        node: (
                            <Group configId="section.premium" title="Premium Settings">
                                <Row wide>
                                    <DesignField
                                        name="premiumMethod"
                                        label="Premium input method"
                                        options={methodOptions}
                                        required
                                    />
                                </Row>
                                {accumulationConfig?.visible !== false && (
                                    <Row>
                                        <DesignField
                                            name="accumulationRate"
                                            label="Accumulation interest rate"
                                            unit="%"
                                            disabled
                                        />
                                    </Row>
                                )}
                                <Row>
                                    <DesignField
                                        name="singlePremium"
                                        label="Single-payment premium"
                                        unit={currency || undefined}
                                        inputMode="decimal"
                                        required={direct}
                                        disabled={!direct}
                                        hint={
                                            currency === 'USD'
                                                ? 'The reference indicates an increased accumulation rate for basic coverage of USD 400,000 or more.'
                                                : undefined
                                        }
                                    />
                                </Row>
                                <Row wide>
                                    <FieldAction
                                        action={
                                            <AppButton
                                                configId="action.ttm"
                                                configurableVisibility
                                                type="button"
                                                variant="outlined"
                                                disabled
                                            >
                                                Get insurer TTM rate
                                            </AppButton>
                                        }
                                    >
                                        <DesignField
                                            name="exchangeRate"
                                            label="Foreign exchange rate"
                                            unit={foreign ? `JPY / ${currency}` : undefined}
                                            inputMode="decimal"
                                            required={foreign}
                                            disabled={!foreign}
                                            hint={
                                                foreign
                                                    ? 'Reference uses this rate for JPY conversion simulations.'
                                                    : undefined
                                            }
                                        />
                                    </FieldAction>
                                </Row>
                                {crossConfig?.visible !== false && (
                                    <Row wide>
                                        <FieldAction
                                            action={
                                                <AppButton
                                                    configId="action.crossRate"
                                                    configurableVisibility
                                                    type="button"
                                                    variant="outlined"
                                                    disabled
                                                >
                                                    Get cross rate
                                                </AppButton>
                                            }
                                        >
                                            <DesignField
                                                name="crossRate"
                                                label="Cross rate (1 AUD = USD)"
                                                unit="USD"
                                                inputMode="decimal"
                                                disabled={currency !== 'AUD'}
                                            />
                                        </FieldAction>
                                    </Row>
                                )}
                            </Group>
                        ),
                    },
                    {
                        id: 'section.payout',
                        node: (
                            <Group configId="section.payout" title="Payout Settings">
                                <Row wide>
                                    <DesignField
                                        name="receiptCurrency"
                                        label="Periodic payment receipt currency"
                                        options={receiptOptions}
                                        required={regular}
                                        disabled={!regular}
                                    />
                                </Row>
                                <Row wide>
                                    <DesignField
                                        name="installments"
                                        label="Number of receipt installments"
                                        inputMode="numeric"
                                        unit="payments"
                                        required={regular}
                                        disabled={!regular}
                                    />
                                </Row>
                                <Row wide>
                                    <FieldAction
                                        action={
                                            <AppButton
                                                configId="action.calculatePremium"
                                                configurableVisibility
                                                type="button"
                                                variant="outlined"
                                                disabled
                                            >
                                                Calculate premium
                                            </AppButton>
                                        }
                                    >
                                        <DesignField
                                            name="desiredPayment"
                                            label="Desired amount per payment"
                                            unit={
                                                receiptCurrency === 'JPY'
                                                    ? 'JPY'
                                                    : receiptCurrency === 'foreign'
                                                      ? currency || undefined
                                                      : undefined
                                            }
                                            inputMode="decimal"
                                            required={desired}
                                            disabled={!desired}
                                        />
                                    </FieldAction>
                                </Row>
                                <Row wide>
                                    <Typography variant="caption" color="text.secondary">
                                        Complete all required fields before calculating. Insurer
                                        rates and premium calculation are not connected.
                                    </Typography>
                                </Row>
                            </Group>
                        ),
                    },
                ]}
            />
        </Stack>
    );
}
// Confirmation: derive review rows from the validated application snapshot.
export function lifeDesignSummary(
    data: Readonly<ApplicationInput>,
): readonly (readonly [string, string, string?])[] {
    const d = data.lifeDesign;
    if (!d) return [];
    const label = (choices: Choice, value: string) =>
        choices.find(([key]) => key === value)?.[1] ?? value;
    return [
        ['Premium effective date', d.referenceDate, 'lifeDesign.referenceDate'],
        ['Course', label(courseOptions, d.course), 'lifeDesign.course'],
        ['Currency', label(currencyOptions, d.currency), 'lifeDesign.currency'],
        [
            'Guarantee period',
            label(guaranteeOptions, d.guaranteePeriod),
            'lifeDesign.guaranteePeriod',
        ],
        ['Premium rider', label(riderOptions, d.rider), 'lifeDesign.rider'],
        ['Premium input method', label(methodOptions, d.premiumMethod), 'lifeDesign.premiumMethod'],
        [
            'Accumulation interest rate',
            d.accumulationRate ? d.accumulationRate + '%' : 'Not provided',
            'lifeDesign.accumulationRate',
        ],
        ...(d.premiumMethod === 'direct'
            ? [
                  [
                      'Single-payment premium',
                      (d.singlePremium ?? '') + ' ' + d.currency,
                      'lifeDesign.singlePremium',
                  ] as const,
              ]
            : []),
        ...(d.currency !== 'JPY'
            ? [
                  [
                      'Foreign exchange rate',
                      (d.exchangeRate ?? '') + ' JPY',
                      'lifeDesign.exchangeRate',
                  ] as const,
              ]
            : []),
        ...(d.currency === 'AUD' && d.crossRate
            ? [['Cross rate', '1 AUD = ' + d.crossRate + ' USD', 'lifeDesign.crossRate'] as const]
            : []),
        ...(d.course === 'regular'
            ? ([
                  [
                      'Receipt currency',
                      label(receiptOptions, d.receiptCurrency ?? ''),
                      'lifeDesign.receiptCurrency',
                  ],
                  ['Receipt installments', d.installments ?? '', 'lifeDesign.installments'],
              ] as const)
            : []),
        ...(d.premiumMethod === 'desired'
            ? [
                  [
                      'Desired amount per payment',
                      d.desiredPayment ?? '',
                      'lifeDesign.desiredPayment',
                  ] as const,
              ]
            : []),
    ];
}

/** Product-owned presence validation; the common workflow delegates to this hook. */
// Validation: return product-specific field issues to the shared schema.
export function lifeApplicationIssues(data: Readonly<ApplicationInput>): readonly FieldIssue[] {
    return data.lifeDesign
        ? []
        : [{ path: ['lifeDesign', 'referenceDate'], message: 'Complete product design' }];
}
