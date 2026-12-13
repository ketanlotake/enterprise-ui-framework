import {
    orderTemplateSections,
    type ComponentConfiguration,
    type ResolvedTemplate,
} from '@framework/configuration';
import type { TemplateSection } from './layouts';

/** Pure server composition helper; the interactive layout consumes these prepared slots. */
export function prepareSections(
    screenId: string,
    sections: readonly TemplateSection[],
    template: ResolvedTemplate,
    components: ComponentConfiguration,
): TemplateSection[] {
    return orderTemplateSections(
        sections,
        template.sectionOrder,
        (id) => components[screenId + '.' + id]?.order,
    ).map((section) => ({
        ...section,
        label:
            components[screenId + '.' + section.id]?.label ??
            (section.labelConfigId
                ? components[screenId + '.' + section.labelConfigId]?.label
                : undefined) ??
            section.label,
    }));
}
