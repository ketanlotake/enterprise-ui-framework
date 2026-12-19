import { readFileSync } from 'node:fs';
import { tenantCatalogue } from '../app/configuration/catalogue/index.ts';
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const expected = [
    ['package.json', JSON.parse(read('package.json')).version, '1.0.0-dev'],
    [
        'backend/pom.xml',
        read('backend/pom.xml').match(
            /<artifactId>enterprise-demo<\/artifactId>\s*<version>([^<]+)<\/version>/,
        )?.[1],
        '1.0.0-SNAPSHOT',
    ],
    [
        'app/contracts/openapi.yaml',
        read('app/contracts/openapi.yaml').match(/^info:.*?\bversion:\s*([^,}\s]+)/m)?.[1],
        '1.0.0-dev',
    ],
    ['app/configuration/catalogue/index.ts', tenantCatalogue.version, 'v1'],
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
