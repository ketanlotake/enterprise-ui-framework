"use client";
import type { ComponentType } from 'react';
import { FormSection } from '@framework/screen-templates';
import type { ScreenConfig } from './config';
export type SectionRegistry = Readonly<Record<string, ComponentType>>;
export function SectionRenderer({ config, registry }: {
    config: ScreenConfig;
    registry: SectionRegistry;
}) {
    return <>{config.sections.map(section => {
            const Component = registry[section.id];
            if (!Component)
                throw new Error(`Missing section: ${section.id}`);
            return <FormSection key={section.id} title={section.title}><Component /></FormSection>;
        })}</>;
}
