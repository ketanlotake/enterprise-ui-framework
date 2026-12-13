// Input: Required documentation paths and documentation indexes.
// Flow: Check existence and resolve local Markdown links.
// Output: Documentation verification summary or failure.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const indexes = ['docs/README.md', 'docs/screens/README.md', 'docs/decisions/README.md'];
const required = [
    ...indexes,
    'AGENTS.md',
    'README.md',
    'VERIFICATION.md',
    'docs/documentation-policy.md',
    'docs/project-status.md',
    'docs/change-journal.md',
    'docs/development-workflow.md',
    'docs/component-catalogue.md',
    'docs/screen-templates.md',
    'docs/typed-configuration.md',
    'docs/architecture-charter.md',
    'docs/system-design-methodology.md',
    'docs/developer-change-guide.md',
    'docs/first-render-performance.md',
    'docs/products/life.md',
    'docs/screens/template.md',
    'docs/decisions/template.md',
];
for (const p of required)
    if (!existsSync(resolve(root, p))) throw new Error('Missing documentation: ' + p);
let count = 0;
for (const p of indexes) {
    const path = resolve(root, p),
        text = readFileSync(path, 'utf8');
    for (const m of text.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)) {
        const link = m[1];
        if (/^(?:[a-z]+:|#)/i.test(link)) continue;
        if (!existsSync(resolve(dirname(path), link.split('#')[0])))
            throw new Error(p + ': broken link ' + link);
        count++;
    }
}
console.log('Documentation structure verified: ' + count + ' local index links.');
