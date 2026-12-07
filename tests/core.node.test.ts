import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveScreen, type ScreenConfig } from '../libs/platform/screen-engine/src/config.ts';
import { scopeKey, can, type AppContext } from '../libs/platform/context/src/index.ts';
const base: ScreenConfig = { id: 'application', title: 'Application', submitLabel: 'Submit', sections: [{ id: 'customer', title: 'Customer' }, { id: 'address', title: 'Address' }, { id: 'payment', title: 'Payment' }] };
test('layers are deterministic and do not mutate base', () => {
    const result = resolveScreen(base, [{ title: 'Life', operations: [{ kind: 'insertAfter', anchor: 'address', section: { id: 'life', title: 'Coverage' } }] }, { submitLabel: 'Review', operations: [{ kind: 'insertAfter', anchor: 'life', section: { id: 'employer', title: 'Employer' } }] }], ['customer', 'life', 'employer']);
    assert.deepEqual(result.sections.map(s => s.id), ['customer', 'address', 'life', 'employer', 'payment']);
    assert.equal(result.submitLabel, 'Review');
    assert.equal(base.sections.length, 3);
});
test('reject duplicate IDs', () => assert.throws(() => resolveScreen(base, [{ operations: [{ kind: 'insertAfter', anchor: 'address', section: { id: 'customer', title: 'Duplicate' } }] }]), /Duplicate/));
test('reject unknown anchors', () => assert.throws(() => resolveScreen(base, [{ operations: [{ kind: 'remove', id: 'not-real' }] }]), /Unknown/));
test('reject removal of mandatory section', () => assert.throws(() => resolveScreen(base, [{ operations: [{ kind: 'remove', id: 'customer' }] }], ['customer']), /Required/));
test('scope keys isolate tenants, products and users', () => {
    const ctx: AppContext = { tenantId: 'alpha', productId: 'life', userId: 'alice', locale: 'en', permissions: ['customer:read'] };
    assert.notDeepEqual(scopeKey(ctx), scopeKey({ ...ctx, tenantId: 'beta' }));
    assert.notDeepEqual(scopeKey(ctx), scopeKey({ ...ctx, productId: 'health' }));
    assert.notDeepEqual(scopeKey(ctx), scopeKey({ ...ctx, userId: 'bob' }));
    assert.equal(can(ctx, 'application:create'), false);
});
