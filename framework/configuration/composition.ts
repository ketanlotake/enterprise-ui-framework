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
    const findSectionIndex = (id: string) => {
        const sectionIndex = sections.findIndex((section) => section.id === id);
        if (sectionIndex < 0) throw Error('Unknown active composition section: ' + id);
        return sectionIndex;
    };
    const insert = (section: ComposedSection, after: string | null) => {
        if (sections.some((existing) => existing.id === section.id))
            throw Error('Duplicate composition section: ' + section.id);
        sections.splice(after === null ? 0 : findSectionIndex(after) + 1, 0, section);
    };
    for (const section of base) {
        validate(section.id, section.renderer);
        if (sections.some((existing) => existing.id === section.id))
            throw Error('Duplicate composition section: ' + section.id);
        sections.push(Object.isFrozen(section) ? section : Object.freeze({ ...section }));
    }
    for (const operation of operations) {
        switch (operation.kind) {
            case 'add':
                validate(operation.id, operation.renderer);
                insert({ id: operation.id, renderer: operation.renderer }, operation.after);
                break;
            case 'remove':
                if (required.includes(operation.id))
                    throw Error('Required composition section: ' + operation.id);
                sections.splice(findSectionIndex(operation.id), 1);
                break;
            case 'replace':
                validate(operation.id, operation.renderer);
                sections[findSectionIndex(operation.id)] = {
                    id: operation.id,
                    renderer: operation.renderer,
                };
                break;
            case 'move': {
                if (operation.after === operation.id)
                    throw Error('Composition section cannot anchor to itself: ' + operation.id);
                const [section] = sections.splice(findSectionIndex(operation.id), 1);
                insert(section!, operation.after);
                break;
            }
            default:
                throw Error('Unknown composition operation');
        }
    }
    for (const id of required)
        if (!sections.some((section) => section.id === id))
            throw Error('Required composition section missing: ' + id);
    for (const section of sections) Object.freeze(section);
    return Object.freeze(sections);
}
