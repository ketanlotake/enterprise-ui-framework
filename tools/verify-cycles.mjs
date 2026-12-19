// Fails when app/ or framework/ source files import each other in a cycle. Type-only imports
// are ignored (they are erased at build time); dynamic import() is ignored because it is the
// sanctioned way to load a module lazily. Usage: pnpm verify:cycles
import ts from 'typescript';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const aliases = Object.entries(
    JSON.parse(readFileSync(join(root, 'tsconfig.base.json'), 'utf8')).compilerOptions.paths,
);
const skip = new Set(['node_modules', '.next', 'target', 'generated', '.nx', 'storybook-static']);
const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
            ? skip.has(entry.name)
                ? []
                : walk(join(dir, entry.name))
            : [join(dir, entry.name)],
    );
const sources = ['app', 'framework']
    .flatMap((dir) => walk(join(root, dir)))
    .filter((path) => /\.(ts|tsx)$/.test(path) && !path.endsWith('.d.ts'));

function locate(from, spec) {
    const alias = aliases.find(([key]) => spec.startsWith(key.slice(0, -1)));
    const target = alias
        ? resolve(root, alias[1][0].slice(0, -1) + spec.slice(alias[0].length - 1))
        : spec.startsWith('.')
          ? resolve(dirname(from), spec)
          : undefined;
    if (!target) return undefined;
    return [
        target,
        target + '.ts',
        target + '.tsx',
        join(target, 'index.ts'),
        join(target, 'index.tsx'),
    ].find((path) => existsSync(path) && statSync(path).isFile());
}

/** Runtime (value) imports and re-exports of one file. */
function imports(path) {
    const source = ts.createSourceFile(
        path,
        readFileSync(path, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
    );
    const found = [];
    for (const node of source.statements) {
        if (!(ts.isImportDeclaration(node) || ts.isExportDeclaration(node))) continue;
        if (!node.moduleSpecifier || !ts.isStringLiteral(node.moduleSpecifier)) continue;
        if (ts.isImportDeclaration(node)) {
            const clause = node.importClause;
            if (clause?.isTypeOnly) continue;
            const bindings = clause?.namedBindings;
            if (
                clause &&
                !clause.name &&
                bindings &&
                ts.isNamedImports(bindings) &&
                bindings.elements.length &&
                bindings.elements.every((element) => element.isTypeOnly)
            )
                continue;
        } else if (
            node.isTypeOnly ||
            (node.exportClause &&
                ts.isNamedExports(node.exportClause) &&
                node.exportClause.elements.length &&
                node.exportClause.elements.every((element) => element.isTypeOnly))
        )
            continue;
        const target = locate(path, node.moduleSpecifier.text);
        if (target) found.push(target);
    }
    return found;
}

const graph = new Map(sources.map((path) => [path, imports(path)]));

// Tarjan's strongly connected components; any component with more than one file is a cycle.
let index = 0;
const order = new Map(),
    low = new Map(),
    stack = [],
    onStack = new Set(),
    cycles = [];
function connect(node) {
    order.set(node, index);
    low.set(node, index++);
    stack.push(node);
    onStack.add(node);
    for (const next of graph.get(node) ?? []) {
        if (!graph.has(next)) continue;
        if (!order.has(next)) {
            connect(next);
            low.set(node, Math.min(low.get(node), low.get(next)));
        } else if (onStack.has(next)) low.set(node, Math.min(low.get(node), order.get(next)));
    }
    if (low.get(node) !== order.get(node)) return;
    const component = [];
    let member;
    do {
        member = stack.pop();
        onStack.delete(member);
        component.push(relative(root, member));
    } while (member !== node);
    if (component.length > 1 || (graph.get(node) ?? []).includes(node))
        cycles.push(component.sort());
}
for (const node of graph.keys()) if (!order.has(node)) connect(node);

if (cycles.length) {
    console.error(`Circular imports found (${cycles.length}):`);
    for (const cycle of cycles) console.error('  - ' + cycle.join('\n    '));
    process.exit(1);
}
console.log(`No circular imports: ${graph.size} files checked.`);
