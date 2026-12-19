'use client';
import { useContext, useId, type ReactNode } from 'react';
import { Box, Button, Paper, Stack, Typography, alpha } from '@mui/material';

import {
    useComponentPresentation,
    useScreenConfiguration,
    AppButton,
} from '#framework/design-system/index.tsx';
import { useScreenTemplate, SectionExpansionContext } from './context';
import { StepFrame, ActionBar } from '#framework/layout-primitives/index.tsx';
import {
    componentEventAction,
    type ComponentEvent,
    type ComponentEventBinding,
    type ConfiguredSummaryField,
} from '#framework/configuration/index.ts';

// Static, translucent-looking surfaces: no live blur, animation or image assets.
const surface = {
    borderRadius: 1,
    borderColor: 'divider',
    bgcolor: 'background.paper',
    boxShadow: 1,
};
export type WorkflowStep = number;
export type SectionIcon = 'person' | 'people' | 'agent' | 'payment' | 'shield';
const paths: Record<SectionIcon, ReactNode> = {
    person: (
        <>
            <circle cx="12" cy="7" r="4" />
            <path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2" />
        </>
    ),
    people: (
        <>
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M16 5a4 4 0 0 1 0 8M18 15a5 5 0 0 1 4 5v1" />
        </>
    ),
    agent: (
        <>
            <path d="M4 14v-3a8 8 0 0 1 16 0v3M4 13H3v5h4v-5H4M20 13h1v5h-4v-5h3M20 18a3 3 0 0 1-3 3h-4" />
        </>
    ),
    payment: (
        <>
            <rect x="2.5" y="5" width="19" height="14" rx="2" />
            <path d="M3 9h18M6 15h4" />
        </>
    ),
    shield: (
        <>
            <path d="m12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6l9-4Z" />
            <path d="m8 12 3 3 5-6" />
        </>
    ),
};
export function WorkflowIcon({ icon }: { icon: SectionIcon }) {
    return (
        <Box
            component="span"
            aria-hidden="true"
            sx={(theme) => ({
                width: 44,
                height: 40,
                flexShrink: 0,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 1,
                bgcolor: alpha(theme.palette.primary.main, 0.08),
                color: 'primary.main',
            })}
        >
            <svg
                width="25"
                height="25"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                {paths[icon]}
            </svg>
        </Box>
    );
}
export function BaseWorkflowFrame({
    step,
    steps,
    sharedComponents,
    title,
    subtitle,
    children,
}: {
    step?: WorkflowStep;
    steps?: readonly string[];
    sharedComponents?: ReactNode;
    title: string;
    subtitle: string;
    children: ReactNode;
}) {
    const config = useComponentPresentation('screen');
    const template = useScreenTemplate();
    return (
        <StepFrame
            step={step}
            steps={steps}
            sharedComponents={sharedComponents}
            title={config?.label ?? title}
            subtitle={config?.description ?? subtitle}
            templateId={template.templateId}
            maxWidth={template.maxWidth}
            headerAlign={template.headerAlign}
            showProgress={template.showProgress}
            showSubtitle={template.showSubtitle}
            progressLabel="Application progress"
        >
            {children}
        </StepFrame>
    );
}
export function WorkflowSection({
    title: baseTitle,
    configId,
    icon,
    children,
    open,
    onToggle,
    events,
    runAction,
    disabledActions,
    onEdit,
    disabled,
}: {
    configId?: string;
    title: string;
    icon: SectionIcon;
    children: ReactNode;
    open?: boolean;
    onToggle?: () => void;
    events?: readonly ComponentEventBinding[];
    runAction?: (id: string, event: ComponentEvent) => void;
    disabledActions?: readonly string[];
    onEdit?: () => void;
    disabled?: boolean;
}) {
    const config = useComponentPresentation(configId);
    const title = config?.label ?? baseTitle;
    const template = useScreenTemplate();
    const id = useId();
    const toggle = useContext(SectionExpansionContext) ? undefined : onToggle;
    function toggleSection() {
        toggle?.();
        if (!configId || disabled || !toggle) return;
        const event = open ? 'onCollapse' : 'onExpand';
        const action = componentEventAction(events, configId, event);
        if (!action || disabledActions?.includes(action)) return;
        if (!runAction) throw Error('Component event handler required: ' + action);
        runAction(action, { componentId: configId, event, expanded: !open });
    }
    return (
        <Paper component="section" variant="outlined" sx={surface} aria-labelledby={`${id}-title`}>
            <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                sx={{ px: 2, py: template.density === 'compact' ? 0.75 : 1.25 }}
            >
                {toggle ? (
                    <Button
                        type="button"
                        disabled={disabled}
                        aria-expanded={open}
                        aria-controls={`${id}-content`}
                        onClick={toggleSection}
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            justifyContent: 'flex-start',
                            textAlign: 'left',
                            color: 'text.primary',
                            gap: 1.5,
                            p: 0,
                        }}
                    >
                        <WorkflowIcon icon={icon} />
                        <Typography
                            component="span"
                            id={`${id}-title`}
                            sx={{ flex: 1, fontWeight: 650, fontSize: { xs: 15, sm: 17 } }}
                        >
                            {title}
                        </Typography>
                        <Box
                            component="span"
                            aria-hidden="true"
                            sx={{ fontSize: 19, lineHeight: 1 }}
                        >
                            {open ? '⌃' : '⌄'}
                        </Box>
                    </Button>
                ) : (
                    <>
                        <WorkflowIcon icon={icon} />
                        <Typography
                            component="h2"
                            id={`${id}-title`}
                            sx={{
                                flex: 1,
                                minWidth: 0,
                                fontWeight: 650,
                                fontSize: { xs: 15, sm: 17 },
                            }}
                        >
                            {title}
                        </Typography>
                        {onEdit && (
                            <AppButton
                                configId={configId ? configId + '.edit' : undefined}
                                variant="text"
                                type="button"
                                aria-label={`Edit ${title}`}
                                disabled={disabled}
                                onClick={onEdit}
                            >
                                Edit
                            </AppButton>
                        )}
                    </>
                )}
            </Stack>
            {/* Keep collapsed inputs mounted so validation and values remain registered. */}
            <Box
                id={`${id}-content`}
                hidden={Boolean(toggle && !open)}
                sx={{
                    px: 2.5,
                    pb: template.density === 'compact' ? 1.25 : 2.25,
                    '&[hidden]': { display: 'none' },
                }}
            >
                {children}
            </Box>
        </Paper>
    );
}
export function PolicyCard({
    title: baseTitle,
    subtitle: baseSubtitle,
    value,
    valueLabel,
    children,
}: {
    title: string;
    subtitle: string;
    value: string;
    valueLabel: string;
    children?: ReactNode;
}) {
    const config = useComponentPresentation('card.policy');
    const title = config?.label ?? baseTitle,
        subtitle = config?.description ?? baseSubtitle;
    return (
        <Paper
            component="section"
            aria-label="Product design"
            variant="outlined"
            sx={(theme) => ({
                ...surface,
                overflow: 'hidden',
                borderColor: alpha(theme.palette.primary.main, 0.18),
                bgcolor: alpha(theme.palette.primary.main, 0.065),
            })}
        >
            <Stack spacing={2} sx={{ p: 2.5 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            component="h2"
                            sx={{
                                fontSize: { xs: 20, sm: 23 },
                                fontWeight: 750,
                                letterSpacing: '-.035em',
                                overflowWrap: 'anywhere',
                            }}
                        >
                            {title}
                        </Typography>
                        <Typography color="text.secondary" variant="body2">
                            {subtitle}
                        </Typography>
                    </Box>
                    <WorkflowIcon icon="shield" />
                </Stack>
                <Box sx={{ borderRadius: 1, p: 2, bgcolor: 'background.paper' }}>
                    <Typography color="text.secondary" variant="body2">
                        {valueLabel}
                    </Typography>
                    <Typography
                        component="p"
                        sx={{
                            fontSize: { xs: 27, sm: 32 },
                            fontWeight: 750,
                            letterSpacing: '-.04em',
                            lineHeight: 1.15,
                            overflowWrap: 'anywhere',
                            fontVariantNumeric: 'tabular-nums',
                            mt: 0.5,
                        }}
                    >
                        {value}
                    </Typography>
                </Box>
            </Stack>
            {children && <Box sx={{ bgcolor: 'background.paper', p: 2.5 }}>{children}</Box>}
        </Paper>
    );
}
export function SummaryRows({ rows }: { rows: readonly (readonly [string, string, string?])[] }) {
    const { screenId, configuration } = useScreenConfiguration();
    const resolved = rows
        .map((row, index) => ({
            row,
            index,
            config: row[2] ? configuration[screenId + '.row.' + row[2]] : undefined,
        }))
        .sort(
            (a, b) =>
                (a.config?.order ?? a.index * 10) - (b.config?.order ?? b.index * 10) ||
                a.index - b.index,
        );
    return (
        <Box component="dl" sx={{ m: 0 }}>
            {resolved.map(({ row: [label, value, id], config }, i) => (
                <Box
                    key={id ?? label}
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.6fr)',
                        gap: 1.5,
                        py: 1,
                        borderBottom: i < rows.length - 1 ? 1 : 0,
                        borderColor: 'divider',
                    }}
                >
                    <Typography component="dt" color="text.secondary" variant="body2">
                        {config?.label ?? label}
                    </Typography>
                    <Typography
                        component="dd"
                        sx={{ m: 0, fontWeight: 500, fontSize: 14, overflowWrap: 'anywhere' }}
                    >
                        {value}
                    </Typography>
                </Box>
            ))}
        </Box>
    );
}
/** Standard read-only projection of configured fields and separately supplied runtime values. */
export function ConfiguredSummary({
    title,
    fields,
    data,
    message,
}: {
    title: string;
    fields: readonly ConfiguredSummaryField[];
    data?: Readonly<Record<string, string | number | null | undefined>>;
    message?: string;
}) {
    const { screenId, configuration } = useScreenConfiguration();
    const visibleFields = fields.filter(
        (field) => configuration[screenId + '.' + field.id]?.visible !== false,
    );
    const display = ({ name, format }: ConfiguredSummaryField) => {
        const value = data && Object.hasOwn(data, name) ? data[name] : undefined;
        if (value == null || value === '') return '—';
        if (typeof value !== 'number') return value;
        if (format === 'currency') {
            const currency = data?.currency;
            return typeof currency === 'string' && /^[A-Z]{3}$/.test(currency)
                ? new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value)
                : String(value);
        }
        return format === 'percent' ? String(value) + '%' : String(value);
    };
    const rows = visibleFields.map(
        (field) => [field.label, display(field), field.id.slice(4)] as const,
    );
    const cardStyle = { ...surface, p: 2 };
    return (
        <Paper component="section" aria-label={title} variant="outlined" sx={cardStyle}>
            <Typography component="h2" variant="h6" sx={{ mb: 1 }}>
                {title}
            </Typography>
            <SummaryRows rows={rows} />
            <Typography role="status" variant="caption" color="text.secondary" display="block">
                {message}
            </Typography>
        </Paper>
    );
}

export function BaseWorkflowActions({ children }: { children: ReactNode }) {
    const template = useScreenTemplate();
    return (
        <ActionBar sticky={template.stickyActions} align={template.actionAlign}>
            {children}
        </ActionBar>
    );
}
