import { freezeDefinition, type ComponentPresentation } from '#framework/configuration/index.ts';
/**
 * A shared section variant (ADR-041): `app/sections/<section>/variants/<scope>.ts`.
 * It applies to every screen that shows `section.<section>`. Field patches are keyed by field
 * name and map to each screen's own component ID (`field.<name>` on input screens,
 * `row.<name>` on review screens), so the difference is written once instead of per screen.
 */
export type SectionVariant = Readonly<{
    sectionId: string;
    fields: Readonly<Record<string, ComponentPresentation>>;
}>;
export function defineSectionVariant(
    sectionId: string,
    patch: Readonly<{ fields: Readonly<Record<string, ComponentPresentation>> }>,
): SectionVariant {
    if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(sectionId)) throw Error('Invalid section ID: ' + sectionId);
    if (!Object.keys(patch.fields).length) throw Error('Empty section variant: ' + sectionId);
    return freezeDefinition({ sectionId, fields: patch.fields });
}
