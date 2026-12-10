export type SectionId = string;
export interface SectionConfig {
    id: SectionId;
    title: string;
}
export interface ScreenConfig {
    id: string;
    title: string;
    submitLabel: string;
    sections: readonly SectionConfig[];
}
export type Operation = {
    kind: 'insertAfter';
    anchor: SectionId;
    section: SectionConfig;
} | {
    kind: 'remove';
    id: SectionId;
} | {
    kind: 'rename';
    id: SectionId;
    title: string;
};
export interface ScreenOverride {
    title?: string;
    submitLabel?: string;
    operations?: readonly Operation[];
}
function unique(sections: readonly SectionConfig[]) {
    if (new Set(sections.map(s => s.id)).size !== sections.length)
        throw new Error('Duplicate section IDs');
}
export function resolveScreen(base: ScreenConfig, layers: readonly ScreenOverride[], required: readonly SectionId[] = []): ScreenConfig {
    const sections = base.sections.map(s => ({ ...s }));
    unique(sections);
    let title = base.title, submitLabel = base.submitLabel;
    for (const layer of layers) {
        title = layer.title ?? title;
        submitLabel = layer.submitLabel ?? submitLabel;
        for (const op of layer.operations ?? []) {
            const id = op.kind === 'insertAfter' ? op.anchor : op.id;
            const index = sections.findIndex(s => s.id === id);
            if (index < 0)
                throw new Error(`Unknown section: ${id}`);
            if (op.kind === 'insertAfter')
                sections.splice(index + 1, 0, { ...op.section });
            else if (op.kind === 'remove')
                sections.splice(index, 1);
            else
                sections[index] = { ...sections[index]!, title: op.title };
            unique(sections);
        }
    }
    for (const id of required)
        if (!sections.some(s => s.id === id))
            throw new Error(`Required section missing: ${id}`);
    return { id: base.id, title, submitLabel, sections };
}
