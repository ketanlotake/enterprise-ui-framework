import type { Panel } from '@workspace/application-sections';

/** Preserve panel preferences and reveal the requested edit section when remounting A101. */
export function restorePanels(panels: Record<Panel, boolean>, sectionId?: string) {
    const panel = (Object.keys(panels) as Panel[]).find((key) => 'section.' + key === sectionId);
    return panel ? { ...panels, [panel]: true } : { ...panels };
}
