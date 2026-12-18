'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';

type FrameProps = {
    title: string;
    children: ReactNode;
    maxWidth: number;
    headerAlign: 'start' | 'center';
    templateId?: string;
};
/** Resolved labels and presentation options arrive from the caller. */
export function PageFrame({
    title,
    children,
    maxWidth,
    headerAlign,
    templateId,
    actions,
    compact = false,
}: FrameProps & { actions?: ReactNode; compact?: boolean }) {
    return (
        <Stack
            data-screen-template={templateId}
            spacing={compact ? 1.5 : 3}
            sx={{ maxWidth, mx: 'auto', minWidth: 0 }}
        >
            <Stack
                direction="row"
                flexWrap="wrap"
                gap={1}
                justifyContent={headerAlign === 'center' ? 'center' : 'space-between'}
                alignItems="center"
            >
                <Typography variant="h4" component="h1">
                    {title}
                </Typography>
                {actions}
            </Stack>
            {children}
        </Stack>
    );
}
export function StepFrame({
    title,
    children,
    maxWidth,
    headerAlign,
    templateId,
    step,
    steps,
    sharedComponents,
    subtitle,
    progressLabel,
    showProgress = true,
    showSubtitle = true,
}: FrameProps & {
    step?: number;
    steps?: readonly string[];
    sharedComponents?: ReactNode;
    subtitle: string;
    progressLabel?: string;
    showProgress?: boolean;
    showSubtitle?: boolean;
}) {
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
        heading.current?.focus();
    }, [step, title]);
    return (
        <Box data-screen-template={templateId} sx={{ maxWidth, mx: 'auto', minWidth: 0 }}>
            <Typography
                ref={heading}
                tabIndex={-1}
                component="h1"
                sx={{
                    textAlign: headerAlign === 'center' ? 'center' : 'start',
                    fontSize: { xs: 28, sm: 36 },
                    fontWeight: 750,
                    letterSpacing: '-.035em',
                    lineHeight: 1.2,
                    outline: 'none',
                }}
            >
                {title}
            </Typography>
            {showSubtitle && (
                <Typography
                    color="text.secondary"
                    sx={{
                        textAlign: headerAlign === 'center' ? 'center' : 'start',
                        mt: 0.75,
                        fontSize: { xs: 14, sm: 16 },
                    }}
                >
                    {subtitle}
                </Typography>
            )}
            {sharedComponents ??
                (showProgress && steps && step !== undefined && (
                    <ProgressIndicator
                        label={progressLabel ?? 'Progress'}
                        stages={steps.map((label, index) => ({
                            id: String(index),
                            label,
                            status:
                                step > index + 1
                                    ? 'completed'
                                    : step === index + 1
                                      ? 'current'
                                      : 'pending',
                        }))}
                    />
                ))}
            {children}
        </Box>
    );
}
/** A display-only component: consumers supply actual milestone statuses. */
export type ProgressStage = Readonly<{
    id: string;
    label: string;
    status: 'pending' | 'current' | 'completed' | 'skipped';
}>;
export function ProgressIndicator({
    stages,
    label,
    compact = false,
}: {
    stages: readonly ProgressStage[];
    label: string;
    compact?: boolean;
}) {
    if (!stages.length) return null;
    return (
        <Box
            component="ol"
            aria-label={label}
            sx={{
                listStyle: 'none',
                px: 0,
                py: compact ? 1 : { xs: 2, sm: 3 },
                m: 0,
                mb: 1.5,
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 1, sm: 2 },
            }}
        >
            {stages.map((stage, index) => (
                <Box
                    component="li"
                    key={stage.id}
                    aria-current={stage.status === 'current' ? 'step' : undefined}
                    data-stage-status={stage.status}
                    aria-label={`${stage.label}: ${stage.status}`}
                    sx={{
                        minWidth: 0,
                        display: 'flex',
                        alignItems: 'center',
                        gap: { xs: 0.75, sm: 1.25 },
                        flex: index < stages.length - 1 ? 1 : '0 1 auto',
                    }}
                >
                    <Box
                        component="span"
                        aria-hidden="true"
                        sx={{
                            display: 'grid',
                            placeItems: 'center',
                            width: compact ? 24 : 32,
                            height: compact ? 24 : 32,
                            flexShrink: 0,
                            borderRadius: '50%',
                            bgcolor:
                                stage.status === 'current' || stage.status === 'completed'
                                    ? 'primary.main'
                                    : 'action.disabledBackground',
                            color:
                                stage.status === 'current' || stage.status === 'completed'
                                    ? 'primary.contrastText'
                                    : 'text.secondary',
                            fontWeight: 600,
                        }}
                    >
                        {stage.status === 'completed'
                            ? '✓'
                            : stage.status === 'skipped'
                              ? '–'
                              : index + 1}
                    </Box>
                    <Typography
                        component="span"
                        sx={{
                            color: stage.status === 'current' ? 'primary.main' : 'text.secondary',
                            fontWeight: stage.status === 'current' ? 650 : 400,
                            fontSize: { xs: 11, sm: 14 },
                            overflowWrap: 'anywhere',
                        }}
                    >
                        {stage.label}
                    </Typography>
                    {index < stages.length - 1 && (
                        <Box
                            aria-hidden="true"
                            sx={{
                                height: '1px',
                                flex: 1,
                                minWidth: 4,
                                bgcolor: stage.status === 'completed' ? 'primary.main' : 'divider',
                            }}
                        />
                    )}
                </Box>
            ))}
        </Box>
    );
}

export function ActionBar({
    children,
    sticky = false,
    align = 'end',
}: {
    children: ReactNode;
    sticky?: boolean;
    align?: 'start' | 'center' | 'end';
}) {
    return (
        <Box
            sx={{
                position: sticky ? 'sticky' : 'static',
                bottom: 0,
                zIndex: sticky ? 2 : undefined,
                bgcolor: sticky ? 'background.default' : undefined,
                pb: sticky ? 1 : 0,
                mt: 3,
                pt: 2,
                borderTop: 1,
                borderColor: 'divider',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent:
                    align === 'start' ? 'flex-start' : align === 'center' ? 'center' : 'flex-end',
                alignItems: 'center',
                gap: 1.5,
                '& .MuiButton-root': { px: 3 },
            }}
        >
            {children}
        </Box>
    );
}
