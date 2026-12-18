import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyPath, parseChanges, screenProblems } from './architecture-review.mjs';

test('change inventory separates production owners, tests and documentation', () => {
    assert.equal(classifyPath('framework/x.ts'), 'platform');
    assert.equal(classifyPath('workspace/backend/src/Main.java'), 'backend');
    assert.equal(classifyPath('workspace/tests/sample.vitest.tsx'), 'test / preview');
    assert.equal(
        classifyPath('workspace/screens/A101/client/sample.stories.tsx'),
        'test / preview',
    );
    assert.equal(classifyPath('workspace/screens/A101/client/screen.tsx'), 'workspace');
    assert.equal(classifyPath('workspace/generated/x.ts'), 'generated');
    assert.equal(classifyPath('docs/03-system-design.md'), 'documentation');
    assert.equal(classifyPath('workspace/tenants/catalogue/src/scope-index.ts'), 'generated');
    assert.deepEqual(parseChanges('A\0framework/new.ts\0M\0workspace/x.ts\0D\0docs/old.md\0'), {
        platform: { added: 1, modified: 0, deleted: 0 },
        workspace: { added: 0, modified: 1, deleted: 0 },
        documentation: { added: 0, modified: 0, deleted: 1 },
    });
    assert.throws(() => parseChanges('A\0'), /Unexpected/);
});
test('screen conventions detect missing START and runtime, ignoring comments and strings', () => {
    assert.deepEqual(
        screenProblems(
            'const definition = defineScreen({ id: "example", START: noInitialization }); const View = () => <ScreenRuntime definition={definition} />;',
        ),
        [],
    );
    assert.deepEqual(
        screenProblems(
            'const definition = defineScreen({ id: "example" }); // START\nconst View = () => <ScreenRuntime definition={definition} />;',
        ),
        ['Missing explicit defineScreen START'],
    );
    assert.deepEqual(
        screenProblems(
            'const definition = defineScreen({ START() {} }); const example = "<ScreenRuntime />";',
        ),
        ['Missing ScreenRuntime entry'],
    );
    assert.equal(
        screenProblems('// defineScreen({ START: noInitialization });\n// <ScreenRuntime />')
            .length,
        2,
    );
});
