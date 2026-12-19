import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));

export function classifyPath(path) {
    if (path.includes('/generated/') || path === 'workspace/tenants/catalogue/src/scope-index.ts')
        return 'generated';
    if (/(^|\/)(tests?|__tests__)\/|\.(?:test|spec|vitest|stories)\.[^.]+$/.test(path))
        return 'test / preview';
    if (path.endsWith('.md') || path.startsWith('docs/')) return 'documentation';
    if (path.startsWith('framework/')) return 'platform';
    if (path.startsWith('workspace/backend/')) return 'backend';
    if (path.startsWith('workspace/')) return 'workspace';
    return 'governance / tooling';
}

export function parseChanges(raw) {
    const parts = raw.split('\0');
    if (parts.at(-1) === '') parts.pop();
    if (parts.length % 2 !== 0) throw Error('Unexpected git change output');
    const counts = {};
    for (let i = 0; i < parts.length; i += 2) {
        const status = parts[i];
        const path = parts[i + 1];
        if (!/^[AMDTUXB]$/.test(status) || !path) throw Error('Unexpected git change record');
        const category = classifyPath(path);
        const count = (counts[category] ??= { added: 0, modified: 0, deleted: 0 });
        count[status === 'A' ? 'added' : status === 'D' ? 'deleted' : 'modified']++;
    }
    return counts;
}

/** Project convention: a screen module declares START explicitly and uses ScreenRuntime. */
export function screenProblems(sourceText, fileName = 'screen.tsx') {
    const source = ts.createSourceFile(
        fileName,
        sourceText,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
    );
    let definitions = 0;
    let explicitStart = 0;
    let runtime = false;
    function visit(node) {
        if (
            ts.isCallExpression(node) &&
            ts.isIdentifier(node.expression) &&
            node.expression.text === 'defineScreen'
        ) {
            definitions++;
            const argument = node.arguments[0];
            if (
                argument &&
                ts.isObjectLiteralExpression(argument) &&
                argument.properties.some(
                    (p) =>
                        (ts.isPropertyAssignment(p) ||
                            ts.isMethodDeclaration(p) ||
                            ts.isShorthandPropertyAssignment(p)) &&
                        (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) &&
                        p.name.text === 'START',
                )
            )
                explicitStart++;
        }
        if (
            (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
            ts.isIdentifier(node.tagName) &&
            node.tagName.text === 'ScreenRuntime'
        )
            runtime = true;
        ts.forEachChild(node, visit);
    }
    visit(source);
    const problems = [];
    if (!definitions || explicitStart !== definitions)
        problems.push('Missing explicit defineScreen START');
    if (!runtime) problems.push('Missing ScreenRuntime entry');
    return problems;
}

function screenOwnership() {
    const problems = [];
    const folder = join(root, 'workspace/screens');
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
        if (!entry.isDirectory() || !/^A\d+-/.test(entry.name)) continue;
        const id = entry.name.split('-')[0];
        const path = join(folder, entry.name);
        for (const required of [
            'identity.ts',
            'configuration.server.ts',
            'client/project.json',
            'client/screen.tsx',
        ]) {
            if (!existsSync(join(path, required)))
                problems.push(relative(root, join(path, required)) + ': missing');
        }
        const screen = join(path, 'client/screen.tsx');
        if (existsSync(screen))
            for (const problem of screenProblems(readFileSync(screen, 'utf8')))
                problems.push(relative(root, screen) + ': ' + problem);
        if (!existsSync(join(root, 'docs/screens', id + '.md')))
            problems.push('Missing screen specification: ' + id);
    }
    return problems;
}

const gates = [
    [
        'Configuration parity',
        ['--experimental-strip-types', 'tools/compile-configuration.mjs', '--check'],
    ],
    ['Client dependency boundary', ['tools/verify-config-boundary.mjs']],
    ['Framework ownership / layout', ['tools/verify-layout.mjs']],
    ['Version policy', ['--experimental-strip-types', 'tools/verify-version.mjs']],
    ['Documentation structure', ['tools/verify-docs.mjs']],
];

function run(command, args) {
    return spawnSync(command, args, {
        cwd: root,
        encoding: 'utf8',
        timeout: 120_000,
        maxBuffer: 2 * 1024 * 1024,
    });
}
function git(args) {
    const result = run('git', args);
    if (result.error || result.status !== 0) throw Error('Unable to resolve git review scope');
    return result.stdout;
}

function main(args) {
    if (
        args.length &&
        (args.length !== 2 || args[0] !== '--base' || !/^[a-f0-9]{7,64}$/i.test(args[1]))
    ) {
        throw Error('Usage: pnpm review:architecture [--base <commit-sha>]');
    }
    const head = git(['rev-parse', 'HEAD']).trim();
    if (git(['status', '--porcelain', '--untracked-files=no']).trim())
        throw Error('Review requires a clean tracked checkout so the report matches its commit');
    const base = args.length
        ? git(['rev-parse', '--verify', args[1] + '^{commit}']).trim()
        : undefined;
    console.log('# UI-first architecture governance evidence\n');
    console.log('Review phase: frontend and Next.js/BFF; supporting backend contract only.');
    console.log('Backend redesign and localization are deferred. Existing gates remain intact.');
    console.log('Commit: ' + head);
    console.log('Scope: ' + (base ? 'PR comparison against ' + base : 'full repository') + '\n');
    if (base) {
        const counts = parseChanges(
            git(['diff', '--name-status', '-z', '--no-renames', base, head, '--']),
        );
        console.log('| Change ownership | Added | Modified | Deleted |');
        console.log('| --- | ---: | ---: | ---: |');
        for (const [category, count] of Object.entries(counts).sort(([a], [b]) =>
            a.localeCompare(b),
        ))
            console.log(
                '| ' +
                    category +
                    ' | ' +
                    count.added +
                    ' | ' +
                    count.modified +
                    ' | ' +
                    count.deleted +
                    ' |',
            );
        console.log('');
    }
    console.log('| Deterministic gate | Result |');
    console.log('| --- | --- |');
    let failures = 0;
    for (const [name, command] of gates) {
        const result = run(process.execPath, command);
        const status = result.error ? 'NOT VERIFIED' : result.status === 0 ? 'PASS' : 'FAIL';
        if (status !== 'PASS') {
            failures++;
            console.error(name + ': ' + (result.error?.message ?? 'exit ' + result.status));
            // Existing CI logs provide detailed diagnostics; do not copy raw source/response data into reports.
        }
        console.log('| ' + name + ' | ' + status + ' |');
    }
    const problems = screenOwnership();
    failures += problems.length;
    console.log(
        '| Screen ownership and explicit START | ' + (problems.length ? 'FAIL' : 'PASS') + ' |\n',
    );
    for (const problem of problems) console.error(problem);
    console.log(
        'Semantic UI review: NOT VERIFIED. UX, API-failure resilience, customization and frontend performance require evidence. Full CI and owner review remain independent requirements.',
    );
    console.log(
        'Deterministic verdict: ' +
            (failures ? 'CHANGES OR INVESTIGATION REQUIRED' : 'CHECKED GATES PASSED'),
    );
    return failures ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        process.exitCode = main(process.argv.slice(2));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
