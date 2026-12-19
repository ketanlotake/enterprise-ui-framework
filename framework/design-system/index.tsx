'use client';
import {
    Button,
    type ButtonProps,
    FormControl,
    FormLabel,
    FormControlLabel,
    RadioGroup,
    Radio,
    FormHelperText,
    TextField,
    type TextFieldProps,
    createTheme,
    ThemeProvider,
    CssBaseline,
} from '@mui/material';
import {
    type ReactNode,
    useMemo,
    createContext,
    useContext,
    useId,
    Children,
    isValidElement,
    type ReactElement,
    type FocusEvent,
    Fragment,
} from 'react';
import {
    resolveConditionalPresentation,
    type ComponentConfiguration,
    type ConditionalPresentationSpec,
    type PresentationScope,
} from '#framework/configuration/index.ts';
import type { Brand } from '#framework/contracts/index.ts';
export type { Brand } from '#framework/contracts/index.ts';
const ComponentConfigurationContext = createContext<{
    screenId: string;
    configuration: ComponentConfiguration;
}>({ screenId: '', configuration: {} });
export function ComponentConfigurationProvider({
    screenId,
    configuration,
    children,
}: {
    screenId: string;
    configuration: ComponentConfiguration;
    children: ReactNode;
}) {
    const value = useMemo(() => ({ screenId, configuration }), [screenId, configuration]);
    return (
        <ComponentConfigurationContext.Provider value={value}>
            {children}
        </ComponentConfigurationContext.Provider>
    );
}
/** One reactive boundary per group of controls. No global user-specific configuration cache. */
export function ConditionalPresentation<Facts, Id extends string>({
    screenId,
    scope,
    ancestry,
    facts,
    spec,
    children,
}: {
    screenId?: string;
    scope: PresentationScope;
    ancestry: readonly string[];
    facts: Readonly<Facts>;
    spec: ConditionalPresentationSpec<Facts, Id>;
    children: ReactNode;
}) {
    const base = useContext(ComponentConfigurationContext);
    const id = screenId ?? base.screenId;
    if (!id || (base.screenId && base.screenId !== id))
        throw Error('Conditional presentation screen mismatch');
    const configuration = useMemo(
        () => resolveConditionalPresentation(base.configuration, id, scope, ancestry, facts, spec),
        [base.configuration, id, scope, ancestry, facts, spec],
    );
    return (
        <ComponentConfigurationProvider screenId={id} configuration={configuration}>
            {children}
        </ComponentConfigurationProvider>
    );
}
export function useComponentPresentation(id?: string) {
    const { screenId, configuration } = useContext(ComponentConfigurationContext);
    return id ? configuration[screenId + '.' + id] : undefined;
}
export function useScreenConfiguration() {
    return useContext(ComponentConfigurationContext);
}
/** Wrap an explicitly optional field/section and its layout slot, not a mandatory control. */
export function ConditionalComponent({
    configId,
    children,
}: {
    configId: string;
    children: ReactNode;
}) {
    const config = useComponentPresentation(configId);
    return config?.visible === false && !config.required ? null : <>{children}</>;
}
export function ConfiguredOrder({
    items,
}: {
    items: readonly { id: string; node: ReactNode; optional?: boolean }[];
}) {
    const { screenId, configuration } = useScreenConfiguration();
    return (
        <>
            {items
                .map((item, index) => ({
                    ...item,
                    index,
                    config: configuration[screenId + '.' + item.id],
                }))
                .filter((i) => !i.optional || i.config?.visible !== false)
                .sort(
                    (a, b) =>
                        (a.config?.order ?? a.index * 10) - (b.config?.order ?? b.index * 10) ||
                        a.index - b.index,
                )
                .map((i) => (
                    <Fragment key={i.id}>{i.node}</Fragment>
                ))}
        </>
    );
}
/** Build one MUI theme from the effective brand, not from screen-specific styles. */
export function createBrandTheme(brand: Brand) {
    return createTheme({
        palette: {
            contrastThreshold: 4.5,
            primary: { main: brand.primary },
            ...(brand.secondary ? { secondary: { main: brand.secondary } } : {}),
            background: {
                default: brand.background ?? '#f4f6fa',
                paper: brand.surface ?? '#fff',
            },
            text: {
                primary: brand.text ?? '#172033',
                secondary: brand.mutedText ?? '#526074',
            },
            divider: brand.border ?? '#e5e9f0',
        },
        shape: { borderRadius: brand.radius },
        typography: {
            fontFamily:
                brand.fontFamily ??
                '-apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif',
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    a: { color: brand.primary },
                },
            },
            MuiButton: {
                defaultProps: { disableElevation: true },
                styleOverrides: {
                    root: {
                        textTransform: 'none',
                        minHeight: brand.buttonMinHeight ?? 44,
                        fontWeight: brand.buttonWeight ?? 600,
                    },
                },
            },
            MuiButtonBase: {
                styleOverrides: {
                    root: {
                        '&.Mui-focusVisible': {
                            outline: '2px solid currentColor',
                            outlineOffset: 2,
                        },
                    },
                },
            },
        },
    });
}

export function DesignProvider({
    brand,
    children,
    baseline = true,
}: {
    brand: Brand;
    children: ReactNode;
    baseline?: boolean;
}) {
    const theme = useMemo(() => createBrandTheme(brand), [brand]);
    return (
        <ThemeProvider theme={theme}>
            {baseline && <CssBaseline />}
            {children}
        </ThemeProvider>
    );
}
export function AppButton({
    configId,
    configurableVisibility = false,
    children,
    ...props
}: ButtonProps & { configId?: string; configurableVisibility?: boolean }) {
    const config = useComponentPresentation(configId);
    if (configurableVisibility && config?.visible === false) return null;
    return (
        <Button
            {...props}
            disabled={props.disabled || config?.disabled}
            variant={config?.variant ?? props.variant ?? 'contained'}
        >
            {config?.label ?? children}
        </Button>
    );
}
export function AppField({
    configId,
    configurableVisibility = false,
    ...props
}: TextFieldProps & { configId?: string; configurableVisibility?: boolean }) {
    const config = useComponentPresentation(
        configId ?? (props.name ? 'field.' + props.name : undefined),
    );
    const id = useId(),
        label = config?.label ?? props.label;
    const helper = props.error ? props.helperText : (config?.description ?? props.helperText);
    const required = props.required || config?.required;
    const children =
        props.select && config?.options
            ? Children.toArray(props.children).filter(
                  (c) =>
                      isValidElement(c) &&
                      config.options!.includes(
                          String((c as ReactElement<{ value?: unknown }>).props.value),
                      ),
              )
            : props.children;
    if (configurableVisibility && !required && config?.visible === false) return null;
    if (props.select && config?.component === 'radio') {
        return (
            <FormControl
                fullWidth
                required={required}
                disabled={props.disabled || config.readOnly || config.disabled}
                error={props.error}
            >
                <FormLabel id={id}>{label}</FormLabel>
                <RadioGroup
                    aria-labelledby={id}
                    name={props.name}
                    value={props.value ?? ''}
                    onChange={props.onChange}
                    onFocus={(event) => {
                        if (
                            event.target instanceof HTMLInputElement &&
                            !event.currentTarget.contains(event.relatedTarget)
                        )
                            props.onFocus?.(event as unknown as FocusEvent<HTMLInputElement>);
                    }}
                    onBlur={(event) => {
                        if (event.target instanceof HTMLInputElement)
                            props.onBlur?.(event as unknown as FocusEvent<HTMLInputElement>);
                    }}
                >
                    {Children.toArray(children).map((c) =>
                        isValidElement(c) ? (
                            <FormControlLabel
                                key={String((c as ReactElement<{ value?: unknown }>).props.value)}
                                value={(c as ReactElement<{ value?: unknown }>).props.value}
                                control={<Radio />}
                                label={(c as ReactElement<{ children?: ReactNode }>).props.children}
                            />
                        ) : null,
                    )}
                </RadioGroup>
                {helper && <FormHelperText>{helper}</FormHelperText>}
            </FormControl>
        );
    }
    return (
        <TextField
            fullWidth
            size="small"
            {...props}
            disabled={props.disabled || config?.readOnly || config?.disabled}
            required={required}
            label={label}
            helperText={helper}
        >
            {children}
        </TextField>
    );
}

export {
    ConfirmationDialog,
    ModalForm,
    SideDrawer,
    AppNotification,
    EmptyState,
    EnterpriseTable,
    FilePicker,
    LocalImagePreview,
    useUnsavedChangesWarning,
    SessionExpiredDialog,
} from './enterprise-controls';
export type { TableColumn, TableSort, TablePage } from './enterprise-controls';
