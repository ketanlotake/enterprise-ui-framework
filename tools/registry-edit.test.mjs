import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { addImport, editSource, insertBefore, camel, pascal, titleCase } from './registry-edit.mjs';

const registry = `import a from './a/tenant.ts';
import type { T } from './contract.ts';
export const tenantDefinitions = Object.freeze({
    a,
} as const satisfies T);
`;
function file(source) {
    const path = join(mkdtempSync(join(tmpdir(), 'registry-edit-')), 'registry.ts');
    writeFileSync(path, source);
    return path;
}
test('generator edits land after the matching import and inside the named block', () => {
    const result = editSource(file(registry), [
        ['import', addImport("import b from './b/tenant.ts';", /\/tenant\.ts';$/)],
        ['entry', insertBefore('export const tenantDefinitions', '} as const', '    b,\n')],
    ]);
    assert.equal(
        result,
        registry
            .replace("tenant.ts';\n", "tenant.ts';\nimport b from './b/tenant.ts';\n")
            .replace('    a,\n', '    a,\n    b,\n'),
    );
});
test('a missing anchor stops the generator instead of half-editing a registry', () => {
    assert.throws(
        () =>
            editSource(file(registry), [['entry', insertBefore('export const missing', '}', 'x')]]),
        /Cannot entry/,
    );
});
test('names derive from one slug', () => {
    assert.equal(camel('policy-details'), 'policyDetails');
    assert.equal(pascal('policy-details'), 'PolicyDetails');
    assert.equal(titleCase('policy-details'), 'Policy Details');
});
