import { readFileSync, writeFileSync } from 'node:fs';
import * as prettier from 'prettier';

/** Small, anchored source edits shared by the generators (ADR-044). Each edit fails loudly when its
 * anchor is missing, so a hand-reshaped registry stops the generator instead of being half-edited. */
export async function writeFormatted(path, source) {
    const options = await prettier.resolveConfig(path);
    writeFileSync(path, await prettier.format(source, { ...options, filepath: path }));
}

export function editSource(path, edits) {
    let source = readFileSync(path, 'utf8');
    for (const [description, edit] of edits) {
        const next = edit(source);
        if (next === source) throw Error(`Cannot ${description} in ${path}; edit it by hand.`);
        source = next;
    }
    return source;
}

/** Insert an import line after the last import that matches `after`. */
export function addImport(line, after = /^import .*;$/m) {
    return (source) => {
        const lines = source.split('\n');
        let index = -1;
        lines.forEach((text, i) => {
            if (after.test(text)) index = i;
        });
        if (index < 0) return source;
        lines.splice(index + 1, 0, line);
        return lines.join('\n');
    };
}

/** Insert text just before the first match of `before` that follows `start`. */
export function insertBefore(start, before, text) {
    return (source) => {
        const from = source.indexOf(start);
        if (from < 0) return source;
        const at = source.indexOf(before, from + start.length);
        if (at < 0) return source;
        return source.slice(0, at) + text + source.slice(at);
    };
}

export const slugPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
export const camel = (slug) => slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
export const pascal = (slug) => camel(slug).replace(/^./, (c) => c.toUpperCase());
export const titleCase = (slug) =>
    slug
        .split('-')
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join(' ');
