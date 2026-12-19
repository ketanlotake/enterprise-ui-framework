/** Standard field trees are data; specialized components remain registered React code. */
type NodeLayout = Readonly<{
    id: string;
    optional?: boolean;
    wide?: boolean;
}>;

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
export function componentTreeIds(nodes: readonly ConfiguredComponent[]): readonly string[] {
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
                    if (!node.button.action && !node.button.disabled)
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
