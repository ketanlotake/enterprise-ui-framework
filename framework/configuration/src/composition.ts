// Input: Base sections, registered renderers, required sections and ordered operations.
// Flow: Validate IDs/renderers; apply operations; enforce required sections; bind renderers.
// Output: Immutable section plan or ordered materialized content.

/** Pure structural composition. Workspace supplies registered IDs, allowed renderers and required slots. */
export type ComposedSection = Readonly<{ id: string; renderer: string }>;
export type CompositionOperation =
    | Readonly<{ kind: 'add'; id: string; renderer: string; after: string | null }>
    | Readonly<{ kind: 'remove'; id: string }>
    | Readonly<{ kind: 'replace'; id: string; renderer: string }>
    | Readonly<{ kind: 'move'; id: string; after: string | null }>;
export type CompositionRegistry = Readonly<Record<string, readonly string[]>>;

export function resolveComposition(
    registry: CompositionRegistry,
    base: readonly ComposedSection[],
    operations: readonly CompositionOperation[],
    required: readonly string[],
): readonly ComposedSection[] {
    const sections: ComposedSection[] = [];
    const validate = (id: string, renderer: string) => {
        if (!Object.hasOwn(registry, id)) throw Error('Unknown composition section: ' + id);
        if (!registry[id]!.includes(renderer))
            throw Error('Incompatible composition renderer: ' + id + '/' + renderer);
    };
    const index = (id: string) => {
        const i = sections.findIndex((section) => section.id === id);
        if (i < 0) throw Error('Unknown active composition section: ' + id);
        return i;
    };
    const insert = (section: ComposedSection, after: string | null) => {
        if (sections.some((s) => s.id === section.id))
            throw Error('Duplicate composition section: ' + section.id);
        sections.splice(after === null ? 0 : index(after) + 1, 0, section);
    };
    for (const section of base) {
        validate(section.id, section.renderer);
        if (sections.some((s) => s.id === section.id))
            throw Error('Duplicate composition section: ' + section.id);
        sections.push({ ...section });
    }
    for (const op of operations) {
        switch (op.kind) {
            case 'add':
                validate(op.id, op.renderer);
                insert({ id: op.id, renderer: op.renderer }, op.after);
                break;
            case 'remove':
                if (required.includes(op.id)) throw Error('Required composition section: ' + op.id);
                sections.splice(index(op.id), 1);
                break;
            case 'replace':
                validate(op.id, op.renderer);
                sections[index(op.id)] = { id: op.id, renderer: op.renderer };
                break;
            case 'move': {
                if (op.after === op.id)
                    throw Error('Composition section cannot anchor to itself: ' + op.id);
                const [section] = sections.splice(index(op.id), 1);
                insert(section!, op.after);
                break;
            }
            default:
                throw Error('Unknown composition operation');
        }
    }
    for (const id of required)
        if (!sections.some((s) => s.id === id))
            throw Error('Required composition section missing: ' + id);
    return Object.freeze(sections.map((s) => Object.freeze(s)));
}

/** Render only resolved IDs; renderer functions remain local to a loaded screen module. */
export function materializeComposition<T extends object>(
    plan: readonly ComposedSection[],
    renderers: Readonly<Record<string, () => T>>,
): Array<T & { id: string }> {
    return plan.map(({ id, renderer }) => {
        if (!Object.hasOwn(renderers, renderer))
            throw Error('Unregistered screen renderer: ' + renderer);
        return { ...renderers[renderer]!(), id };
    });
}
