import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';
import { screenFolders } from './screen-folders.mjs';
import { isProduct, isTenant, supportsScope, tenantPath } from '../app/configuration/scope.ts';
import { resolveTenantPolicy } from '../app/configuration/manager.ts';
import { resolveScreenConfiguration } from '../app/configuration/catalogue/screen-resolver.ts';
import { resolveApplicationProcess } from '../app/configuration/catalogue/process-resolver.ts';
import { resolveApplicationFlow } from '../app/configuration/catalogue/flow-resolver.ts';
import { scopeVocabulary } from '../app/configuration/catalogue/scope-rules.ts';
import { scopeNameChain } from '../app/configuration/scope-names.ts';
import { screenMetadata } from '../app/screens/catalogue/catalogue.server.ts';
import { screenNavigation } from '../app/screens/catalogue/identities.ts';
import { screenOverrideLoaders } from '../app/screens/catalogue/overrides.generated.ts';
import { sectionVariantLoaders } from '../app/sections/variants.generated.ts';
import { processVariantLoaders } from '../app/processes/application/definition/variants.generated.ts';

// Usage: pnpm config:report delta-12 life
// Prints what one tenant and product actually get: inheritance chain, policy, process, menu, and
// per screen the template and the override and section-variant files that apply (ADR-044).
// Read-only; it resolves through the same code the portal uses.
const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const [tenantId, productId] = process.argv.slice(2);
if (!tenantId || !productId || !isTenant(tenantId) || !isProduct(productId)) {
    console.error(
        'Usage: pnpm config:report <tenant> <product>   e.g. pnpm config:report delta-12 life',
    );
    process.exit(1);
}
if (!supportsScope(tenantId, productId)) {
    console.error(
        `${productId} is not offered to ${tenantId} (see allowedTenants in its definition).`,
    );
    process.exit(1);
}
const screenPaths = new Map(screenFolders(repoRoot).map(({ name, path }) => [name, path]));
const scope = { tenantId, productId };
const ancestry = tenantPath(tenantId);
const chain = scopeNameChain(scope, ancestry, scopeVocabulary);
const policy = resolveTenantPolicy(tenantId, productId);
const processDefinition = await resolveApplicationProcess(scope, ancestry);
const lines = [];
const out = (text = '') => lines.push(text);

out(`# Configuration report: ${tenantId} / ${productId}`);
out();
out(`Tenant chain: ${ancestry.join(' > ')}`);
out(`Scope names checked (least to most specific): common, ${chain.join(', ')}`);
out();
out('## Policy');
out(`- Title: ${policy.title ?? 'product default'}`);
out(`- Brand: ${policy.brand.name} (primary ${policy.brand.primary})`);
out(`- Coverage options: ${policy.coverageOptions.join(', ')}`);
out(`- Employer required: ${policy.employerRequired ? 'yes' : 'no'}`);
out(`- Submit label: ${policy.submitLabel}`);
out();
out('## Application process');
const processFiles = chain.filter((name) => Object.hasOwn(processVariantLoaders.application, name));
for (const step of processDefinition.steps) out(`- ${step.stage}: ${step.screen} (${step.label})`);
out(
    `- Variant files: ${processFiles.length ? processFiles.map((n) => n + '.ts').join(', ') : 'none (standard process)'}`,
);
out();
out('## Next-screen rules');
const flow = await resolveApplicationFlow(scope, ancestry, processDefinition);
for (const [screen, actions] of Object.entries(flow))
    for (const [action, next] of Object.entries(actions))
        out(
            `- ${screen} ${action}: ` +
                next
                    .map(({ when, to }) => (when ? `if ${when} → ${to}` : `→ ${to}`))
                    .join(', otherwise '),
        );
out();
out('## Menu');
for (const entry of screenNavigation)
    out(
        `- /${tenantId}/${productId}${entry.path ? '/' + entry.path : ''} → ${entry.screenId}` +
            (entry.permission ? ` (needs ${entry.permission})` : ''),
    );
out();
out('## Screens');
for (const [id, metadata] of Object.entries(screenMetadata)) {
    const configuration = await resolveScreenConfiguration(scope, id);
    const overrides = chain.filter((name) => Object.hasOwn(screenOverrideLoaders[id] ?? {}, name));
    const folder = metadata.identity.folder;
    const path = relative(repoRoot, screenPaths.get(folder));
    const sections = (metadata.sectionFields ? metadata.sections : [])
        .map((section) => section.replace(/^section\./, ''))
        .flatMap((section) =>
            chain
                .filter((name) => Object.hasOwn(sectionVariantLoaders[section] ?? {}, name))
                .map((name) => `sections/${section}/variants/${name}.ts`),
        );
    out(`### ${id} ${metadata.identity.name}`);
    out(`- Template: ${configuration.template.templateId ?? 'default'}`);
    out(
        `- Overrides: ${overrides.length ? overrides.map((n) => `${path}/overrides/${n}.ts`).join(', ') : 'none (common only)'}`,
    );
    out(`- Section variants: ${sections.length ? sections.join(', ') : 'none'}`);
}
console.log(lines.join('\n'));
