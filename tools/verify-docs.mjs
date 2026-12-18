import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const required = [
    'AGENTS.md',
    'README.md',
    'VERIFICATION.md',
    'docs/README.md',
    'docs/01-executive-proposal.md',
    'docs/02-framework-capabilities.md',
    'docs/03-system-design.md',
    'docs/04-architecture-decisions.md',
    'docs/05-developer-handbook.md',
    'docs/06-engineering-governance.md',
    'docs/07-roadmap.md',
    'docs/future-scope.md',
    'docs/decisions/README.md',
    'docs/decisions/template.md',
    'docs/screens/README.md',
    'docs/screens/template.md',
    'docs/products/life.md',
    'docs/products/health.md',
    'docs/reference/design-foundations.md',
    'docs/reference/screen-configuration.md',
    'docs/reference/ui-catalogue.md',
    'docs/reference/workflow-and-interactions.md',
    'docs/reference/a101-execution-walkthrough.md',
    'docs/reference/performance.md',
    'docs/reference/architecture-governance.md',
    'docs/evidence/change-journal.md',
    'docs/evidence/audits.md',
    '.github/agents/architecture-governance.agent.md',
    '.agents/skills/architecture-governance/SKILL.md',
];
for (const path of required)
    if (!existsSync(resolve(root, path))) throw new Error('Missing documentation: ' + path);

function markdownFiles(directory) {
    return readdirSync(resolve(root, directory), { withFileTypes: true }).flatMap((entry) => {
        const path = directory + '/' + entry.name;
        if (entry.isDirectory()) return markdownFiles(path);
        return entry.isFile() && entry.name.endsWith('.md') ? [path] : [];
    });
}

const docs = markdownFiles('docs');
const indexes = [
    { directory: 'docs/decisions', pattern: /^ADR-\d+\.md$/ },
    { directory: 'docs/screens', pattern: /^A\d+\.md$/ },
];
for (const { directory, pattern } of indexes) {
    const index = readFileSync(resolve(root, directory, 'README.md'), 'utf8');
    for (const file of readdirSync(resolve(root, directory)).filter((name) => pattern.test(name)))
        if (!index.includes('](' + file + ')'))
            throw new Error(directory + '/README.md: unindexed specification or decision ' + file);
}

const markdown = new Set([...docs, ...required]);
let count = 0;
for (const p of markdown) {
    const path = resolve(root, p);
    const text = readFileSync(path, 'utf8');
    for (const m of text.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)) {
        const link = m[1];
        if (/^(?:[a-z]+:|#)/i.test(link)) continue;
        if (!existsSync(resolve(dirname(path), link.split('#')[0])))
            throw new Error(p + ': broken link ' + link);
        count++;
    }
}
console.log('Documentation structure verified: ' + markdown.size + ' files, ' + count + ' links.');
