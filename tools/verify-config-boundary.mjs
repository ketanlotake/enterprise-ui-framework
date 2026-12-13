// Input: Workspace TypeScript source tree and import aliases.
// Flow: Parse imports; resolve dependency paths; check client/server boundary rules.
// Output: Verification result or boundary violation.

import ts from 'typescript';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const aliases = JSON.parse(readFileSync(join(root, 'tsconfig.base.json'), 'utf8')).compilerOptions
    .paths;
const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
            ? ['node_modules', '.next', 'target', 'generated', '.nx', 'storybook-static'].includes(
                  e.name,
              )
                ? []
                : walk(join(dir, e.name))
            : [join(dir, e.name)],
    );
const sources = walk(join(root, 'workspace')).filter(
    (p) =>
        /\.(ts|tsx)$/.test(p) &&
        !p.includes('/tests/') &&
        !p.includes('/generated/') &&
        !p.includes('/node_modules/') &&
        !p.includes('/.next/'),
);
const parsed = new Map(),
    seen = new Set();
function parse(path) {
    if (!parsed.has(path))
        parsed.set(
            path,
            ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true),
        );
    return parsed.get(path);
}
function locate(from, spec) {
    const target = aliases[spec]?.[0]
        ? resolve(root, aliases[spec][0])
        : spec.startsWith('.')
          ? resolve(dirname(from), spec)
          : undefined;
    if (!target) return;
    return [
        target,
        target + '.ts',
        target + '.tsx',
        join(target, 'index.ts'),
        join(target, 'index.tsx'),
    ].find((p) => existsSync(p) && statSync(p).isFile());
}
function visit(path, chain = []) {
    if (seen.has(path)) return;
    seen.add(path);
    const rel = relative(root, path);
    if (
        rel.endsWith('.server.ts') ||
        /workspace\/tenants\/catalogue\/src\/(?:configuration\/|index\.ts$|hierarchy\.ts$|manager\.ts$|component-configuration\.ts$|template-configuration\.ts$)/.test(
            rel,
        )
    )
        throw Error(
            'Server configuration in browser dependency graph: ' + [...chain, rel].join(' -> '),
        );
    if (!/\.(ts|tsx)$/.test(path)) return;
    const source = parse(path);
    function follow(spec) {
        const target = locate(path, spec);
        if (target) visit(target, [...chain, rel]);
    }
    function node(n) {
        if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
            const c = n.importClause,
                b = c?.namedBindings;
            if (
                c?.isTypeOnly ||
                (!c?.name &&
                    b &&
                    ts.isNamedImports(b) &&
                    b.elements.length &&
                    b.elements.every((e) => e.isTypeOnly))
            )
                return;
            if (n.moduleSpecifier.text === 'server-only')
                throw Error(
                    'Server-only module reached by client: ' + [...chain, rel].join(' -> '),
                );
            follow(n.moduleSpecifier.text);
        } else if (
            ts.isExportDeclaration(n) &&
            !n.isTypeOnly &&
            n.moduleSpecifier &&
            ts.isStringLiteral(n.moduleSpecifier)
        ) {
            if (
                n.exportClause &&
                ts.isNamedExports(n.exportClause) &&
                n.exportClause.elements.every((e) => e.isTypeOnly)
            )
                return;
            follow(n.moduleSpecifier.text);
        } else if (
            ts.isCallExpression(n) &&
            n.expression.kind === ts.SyntaxKind.ImportKeyword &&
            n.arguments[0] &&
            ts.isStringLiteral(n.arguments[0])
        )
            follow(n.arguments[0].text);
        ts.forEachChild(n, node);
    }
    node(source);
}
for (const p of sources)
    if (
        parse(p).statements.some(
            (s) =>
                ts.isExpressionStatement(s) &&
                ts.isStringLiteral(s.expression) &&
                s.expression.text === 'use client',
        )
    )
        visit(p);
console.log(
    'Client dependency graph verified; ' +
        seen.size +
        ' local modules, no full configuration catalogue.',
);
