'use client';
import type { ReactNode } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { MenuItem, Stack, Typography, Box, InputAdornment } from '@mui/material';
import {
    AppField,
    AppButton,
    useScreenConfiguration,
    useComponentPresentation,
    ConfiguredOrder,
    ConditionalComponent,
    ConditionalPresentation,
} from '@company/design-system';
import { WorkflowSection } from '@company/screen-templates';
import { configuredDefaults } from '@framework/configuration';
import { tenantPath, type AppContext } from '@workspace/scope';
import { lifeDesignPresentation } from './life-presentation';
import type { ApplicationInput, LifeDesign } from '@company/data-access';
import {
    courseOptions,
    currencyOptions,
    guaranteeOptions,
    riderOptions,
    methodOptions,
    receiptOptions,
    lifeDesignDefaults,
    type Choice,
} from '@workspace/shared-life';
type DesignKey = keyof LifeDesign;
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
export function LifeProductDesign({ workspace }: { workspace: AppContext }) {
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
    return (
        <ConditionalPresentation
            scope={workspace}
            ancestry={tenantPath(workspace.tenantId)}
            facts={{ form: { currency, course, premiumMethod }, backend: {} }}
            spec={lifeDesignPresentation}
        >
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
                                                            {
                                                                lifeDesign: {
                                                                    ...lifeDesignDefaults,
                                                                },
                                                            },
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
                                    <ConditionalComponent configId="field.lifeDesign.accumulationRate">
                                        <Row>
                                            <DesignField
                                                name="accumulationRate"
                                                label="Accumulation interest rate"
                                                unit="%"
                                                disabled
                                            />
                                        </Row>
                                    </ConditionalComponent>
                                    <Row>
                                        <DesignField
                                            name="singlePremium"
                                            label="Single-payment premium"
                                            unit={currency || undefined}
                                            inputMode="decimal"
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
                                                disabled={!foreign}
                                                hint={
                                                    foreign
                                                        ? 'Reference uses this rate for JPY conversion simulations.'
                                                        : undefined
                                                }
                                            />
                                        </FieldAction>
                                    </Row>
                                    <ConditionalComponent configId="field.lifeDesign.crossRate">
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
                                    </ConditionalComponent>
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
                                            disabled={!regular}
                                        />
                                    </Row>
                                    <Row wide>
                                        <DesignField
                                            name="installments"
                                            label="Number of receipt installments"
                                            inputMode="numeric"
                                            unit="payments"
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
        </ConditionalPresentation>
    );
}
