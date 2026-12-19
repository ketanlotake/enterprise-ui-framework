'use client';
import { Controller, useFormContext } from 'react-hook-form';
import { Box, InputAdornment, MenuItem, Stack, Typography } from '@mui/material';
import {
    AppButton,
    AppField,
    ConfiguredOrder,
    useComponentPresentation,
} from '#framework/design-system/index.tsx';
import {
    componentEventAction,
    type ComponentEvent,
    type ComponentEventBinding,
    type ConfiguredComponent,
    type ConfiguredField,
} from '#framework/configuration/index.ts';
import { WorkflowSection } from './WorkflowLayout';

type FormTreeBindings = {
    units?: Readonly<Record<string, string | undefined>>;
    events?: readonly ComponentEventBinding[];
    runAction?: (id: string, event: ComponentEvent) => void;
    disabledActions?: readonly string[];
};

function ConfiguredFieldRenderer({
    node,
    units,
    events,
    runAction,
    disabledActions,
}: { node: ConfiguredField } & FormTreeBindings) {
    const { control, getValues } = useFormContext();
    const presentation = useComponentPresentation(node.id);
    const changeAction = componentEventAction(events, node.id, 'onChange');
    const blurAction = componentEventAction(events, node.id, 'onBlur');
    const focusAction = componentEventAction(events, node.id, 'onFocus');
    const selectAction = componentEventAction(events, node.id, 'onSelect');
    const clearAction = componentEventAction(events, node.id, 'onClear');
    const canDispatch = !node.disabled && !presentation?.disabled && !presentation?.readOnly;
    function emit(action: string | undefined, event: ComponentEvent) {
        if (!action || !canDispatch || disabledActions?.includes(action)) return;
        if (!runAction) throw Error('Component event handler required: ' + action);
        runAction(action, event);
    }
    const value = () => String(getValues(node.name) ?? '');
    const unit = units?.[node.id] ?? node.unit;
    const adornment = unit ? <InputAdornment position="end">{unit}</InputAdornment> : undefined;
    const fieldElement = (
        <Controller
            name={node.name}
            control={control}
            render={({ field, fieldState }) => {
                const { ref, ...binding } = field;
                const options = node.options?.filter(
                    ([value]) =>
                        presentation?.options ||
                        !node.defaultOptions ||
                        node.defaultOptions.includes(value) ||
                        field.value === value,
                );
                return (
                    <AppField
                        {...binding}
                        {...(changeAction || selectAction || clearAction
                            ? {
                                  onChange: (event) => {
                                      const previous = value();
                                      field.onChange(event);
                                      const next = value();
                                      if (next === previous) return;
                                      // A semantic event takes precedence over the generic change.
                                      if (clearAction && previous !== '' && next === '')
                                          emit(clearAction, {
                                              componentId: node.id,
                                              event: 'onClear',
                                              value: next,
                                          });
                                      else if (selectAction && node.options)
                                          emit(selectAction, {
                                              componentId: node.id,
                                              event: 'onSelect',
                                              value: next,
                                          });
                                      else
                                          emit(changeAction, {
                                              componentId: node.id,
                                              event: 'onChange',
                                              value: next,
                                          });
                                  },
                              }
                            : {})}
                        {...(blurAction
                            ? {
                                  onBlur: (event) => {
                                      field.onBlur();
                                      if (event.currentTarget.contains(event.relatedTarget)) return;
                                      emit(blurAction, {
                                          componentId: node.id,
                                          event: 'onBlur',
                                          value: value(),
                                      });
                                  },
                              }
                            : {})}
                        {...(focusAction
                            ? {
                                  onFocus: () =>
                                      emit(focusAction, {
                                          componentId: node.id,
                                          event: 'onFocus',
                                          value: value(),
                                      }),
                              }
                            : {})}
                        inputRef={ref}
                        value={field.value ?? ''}
                        configId={node.id}
                        label={node.label}
                        type={node.input ?? 'text'}
                        required={node.required}
                        disabled={node.disabled}
                        select={!!node.options}
                        error={!!fieldState.error}
                        helperText={fieldState.error?.message}
                        slotProps={{
                            ...(node.input === 'date' ? { inputLabel: { shrink: true } } : {}),
                            ...(unit ? { input: { endAdornment: adornment } } : {}),
                            ...(node.inputMode ? { htmlInput: { inputMode: node.inputMode } } : {}),
                        }}
                    >
                        {options?.map(([value, label]) => (
                            <MenuItem key={value} value={value}>
                                {label}
                            </MenuItem>
                        ))}
                    </AppField>
                );
            }}
        />
    );
    const button = node.button;
    if (!button) return fieldElement;
    const clickAction = componentEventAction(events, button.id, 'onClick');
    const actionButton = (
        <AppButton
            configId={button.id}
            configurableVisibility
            type="button"
            variant="outlined"
            disabled={
                button.disabled ||
                !clickAction ||
                !runAction ||
                disabledActions?.includes(clickAction)
            }
            onClick={() => {
                if (clickAction)
                    runAction?.(clickAction, { componentId: button.id, event: 'onClick' });
            }}
        >
            {button.label}
        </AppButton>
    );
    return button.placement === 'below' ? (
        <Stack spacing={1.25} alignItems="flex-start">
            {fieldElement}
            {actionButton}
        </Stack>
    ) : (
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
            {fieldElement}
            {actionButton}
        </Box>
    );
}

function ConfiguredNodeRenderer({
    node,
    ...bindings
}: { node: ConfiguredComponent } & FormTreeBindings) {
    const presentation = useComponentPresentation(node.id);
    if (node.type === 'group') {
        const columns = presentation?.columns === 2 ? 'repeat(2,minmax(0,1fr))' : 'minmax(0,1fr)';
        return (
            <WorkflowSection configId={node.id} title={node.label} icon="shield">
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: columns },
                        gap: 2,
                        alignItems: 'start',
                    }}
                >
                    <ConfiguredFormTree nodes={node.children} {...bindings} />
                </Box>
            </WorkflowSection>
        );
    }
    return (
        <Box sx={{ minWidth: 0, gridColumn: node.wide ? '1 / -1' : undefined }}>
            {node.type === 'field' ? (
                <ConfiguredFieldRenderer node={node} {...bindings} />
            ) : (
                <Typography variant="caption" color="text.secondary">
                    {node.text}
                </Typography>
            )}
        </Box>
    );
}

/** Recursive standard form renderer. Stable IDs preserve React identity during reordering. */
export function ConfiguredFormTree({
    nodes,
    ...bindings
}: { nodes: readonly ConfiguredComponent[] } & FormTreeBindings) {
    if (bindings.events?.length && !bindings.runAction)
        throw Error('Component event handler required');
    return (
        <ConfiguredOrder
            items={nodes.map((node) => ({
                id: node.id,
                optional: node.optional,
                node: <ConfiguredNodeRenderer node={node} {...bindings} />,
            }))}
        />
    );
}
