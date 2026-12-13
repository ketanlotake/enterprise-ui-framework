// Input: Repository version declarations and expected unreleased version values.
// Flow: Read the version sources and compare them with the baseline.
// Output: Version verification result or mismatch.

import { readFileSync } from 'node:fs';
import { tenantCatalogue } from '../workspace/tenants/catalogue/src/configuration/index.ts';
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const expected = [
    ['package.json', JSON.parse(read('package.json')).version, '1.0.0-dev'],
    [
        'workspace/backend/pom.xml',
        read('workspace/backend/pom.xml').match(
            /<artifactId>enterprise-demo<\/artifactId>\s*<version>([^<]+)<\/version>/,
        )?.[1],
        '1.0.0-SNAPSHOT',
    ],
    [
        'workspace/contracts/openapi.yaml',
        read('workspace/contracts/openapi.yaml').match(/^info:.*?\bversion:\s*([^,}\s]+)/m)?.[1],
        '1.0.0-dev',
    ],
    ['workspace/tenants/catalogue/src/configuration/index.ts', tenantCatalogue.version, 'v1'],
];
for (const [path, actual, version] of expected) {
    if (actual !== version)
        throw new Error(
            path +
                ': expected ' +
                version +
                '; found ' +
                actual +
                '. Release version changes require explicit approval and a coordinated update to this guard.',
        );
}
console.log('Verified unreleased V1 development baseline.');
