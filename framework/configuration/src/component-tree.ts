/** Standard field trees are data; specialized components remain registered React code. */
type NodeLayout = Readonly<{
    id: string;
    optional?: boolean;
    wide?: boolean;
}>;

/** Only events supported by the actual renderer can be bound. No executable callbacks in metadata. */
export type FieldEventName = 'onChange' | 'onBlur' | 'onFocus' | 'onSelect' | 'onClear';
export type SectionEventName = 'onExpand' | 'onCollapse';
export type ComponentEventName = FieldEventName | SectionEventName | 'onClick';
export type ComponentEventBinding<Action extends string = string> = Readonly<{
    componentId: string;
    event: ComponentEventName;
    action: Action;
}>;

/** Normalized user-interaction facts, never a DOM event or a backend-supplied field path. */
export type ComponentEvent =
    | Readonly<{ componentId: string; event: FieldEventName; value: string }>
    | Readonly<{ componentId: string; event: 'onClick' }>
    | Readonly<{ componentId: string; event: SectionEventName; expanded: boolean }>;

export function componentEventAction(
    events: readonly ComponentEventBinding[] | undefined,
    componentId: string,
    event: ComponentEventName,
): string | undefined {
    return events?.find((binding) => binding.componentId === componentId && binding.event === event)
        ?.action;
}

/** Already-selected scope fragments: later bindings replace the same target/event only. */
export function mergeComponentEvents(
    layers: readonly (readonly ComponentEventBinding[])[],
): readonly ComponentEventBinding[] {
    const result = new Map<string, ComponentEventBinding>();
    for (const layer of layers) {
        const seen = new Set<string>();
        for (const binding of layer) {
            const key = binding.componentId + ':' + binding.event;
            if (seen.has(key)) throw Error('Duplicate component event: ' + key);
            seen.add(key);
            result.set(key, binding);
        }
    }
    return Object.freeze([...result.values()]);
}

export type ConfiguredButton = Readonly<{
    id: string;
    label: string;
    action?: string;
    disabled?: boolean;
    placement?: 'inline' | 'below';
}>;

export type ConfiguredField = NodeLayout &
    Readonly<{
        type: 'field';
        name: string;
        label: string;
        input?: 'text' | 'email' | 'date';
        inputMode?: 'decimal' | 'numeric';
        options?: readonly (readonly [string, string])[];
        defaultOptions?: readonly string[];
        required?: boolean;
        disabled?: boolean;
        unit?: string;
        button?: ConfiguredButton;
    }>;

export type ConfiguredComponent =
    | ConfiguredField
    | (NodeLayout &
          Readonly<{
              type: 'group';
              label: string;
              children: readonly ConfiguredComponent[];
          }>)
    | (NodeLayout & Readonly<{ type: 'note'; text: string }>);

export function configuredField(
    name: string,
    definition: Omit<ConfiguredField, 'id' | 'type' | 'name'>,
): ConfiguredField {
    return { id: 'field.' + name, type: 'field', name, ...definition };
}

/** Reject duplicate identities and invalid field references before rendering. */
export function componentTreeIds(
    nodes: readonly ConfiguredComponent[],
    events?: readonly ComponentEventBinding[],
): readonly string[] {
    const ids = new Set<string>();
    const forbidden = ['__proto__', 'constructor', 'prototype'];
    function register(id: string) {
        if (!/^[-\w]+(?:\.[-\w]+)+$/.test(id) || ids.has(id))
            throw Error('Invalid or duplicate component ID: ' + id);
        if (id.split('.').some((key) => forbidden.includes(key)))
            throw Error('Unsafe component ID: ' + id);
        ids.add(id);
    }
    function visit(node: ConfiguredComponent) {
        register(node.id);
        switch (node.type) {
            case 'group':
                node.children.forEach(visit);
                break;
            case 'field': {
                if (node.id !== 'field.' + node.name)
                    throw Error('Invalid configured field path: ' + node.name);
                const options = node.options?.map(([value]) => value) ?? [];
                if (new Set(options).size !== options.length)
                    throw Error('Duplicate field options: ' + node.id);
                if (node.defaultOptions?.some((value) => !options.includes(value)))
                    throw Error('Unknown default option: ' + node.id);
                if (node.button) {
                    register(node.button.id);
                    if (
                        !node.button.action &&
                        !node.button.disabled &&
                        !componentEventAction(events, node.button.id, 'onClick')
                    )
                        throw Error('Button requires registered action: ' + node.button.id);
                }
                break;
            }
            case 'note':
                break;
            default:
                throw Error('Unknown configured component type');
        }
    }
    nodes.forEach(visit);
    return Object.freeze([...ids]);
}

/** Validate the active tree, target capability, duplicate binding and local action allowlist. */
export function validateComponentEvents(
    nodes: readonly ConfiguredComponent[],
    bindings: readonly ComponentEventBinding[],
    allowedActions: readonly string[],
    expandableSections: readonly string[] = [],
): void {
    componentTreeIds(nodes, bindings);
    const supported = new Map<string, readonly ComponentEventName[]>();
    for (const section of expandableSections) supported.set(section, ['onExpand', 'onCollapse']);
    function visit(node: ConfiguredComponent) {
        if (node.type === 'group') node.children.forEach(visit);
        if (node.type !== 'field') return;
        supported.set(node.id, [
            'onChange',
            'onBlur',
            'onFocus',
            'onClear',
            ...(node.options ? ['onSelect' as const] : []),
        ]);
        if (node.button) {
            supported.set(node.button.id, ['onClick']);
            const binding = componentEventAction(bindings, node.button.id, 'onClick');
            if (binding && node.button.action && binding !== node.button.action)
                throw Error('Conflicting component event action: ' + node.button.id);
        }
    }
    nodes.forEach(visit);
    const seen = new Set<string>();
    for (const binding of bindings) {
        if (!supported.get(binding.componentId)?.includes(binding.event))
            throw Error(
                'Unsupported component event: ' + binding.componentId + ' ' + binding.event,
            );
        const key = binding.componentId + ':' + binding.event;
        if (seen.has(key)) throw Error('Duplicate component event: ' + key);
        if (!allowedActions.includes(binding.action))
            throw Error('Unregistered component event action: ' + binding.action);
        seen.add(key);
    }
}

/** Read-only summary layout; values arrive separately from runtime state. */
export type ConfiguredSummaryField = Readonly<{
    id: string;
    name: string;
    label: string;
    format?: 'currency' | 'decimal' | 'percent';
}>;

export function summaryFieldIds(fields: readonly ConfiguredSummaryField[]): readonly string[] {
    const ids = new Set<string>();
    for (const field of fields) {
        if (
            !/^row\.[-\w]+(?:\.[-\w]+)*$/.test(field.id) ||
            !/^[-\w]+$/.test(field.name) ||
            ['__proto__', 'constructor', 'prototype'].includes(field.name) ||
            !field.label.trim() ||
            (field.format !== undefined &&
                !['currency', 'decimal', 'percent'].includes(field.format)) ||
            ids.has(field.id)
        )
            throw Error('Invalid or duplicate summary field: ' + field.id);
        ids.add(field.id);
    }
    return Object.freeze([...ids]);
}
