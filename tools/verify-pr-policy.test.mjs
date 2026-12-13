// Input: Representative branch/title policy inputs.
// Flow: Exercise verifyPrPolicy with accepted and rejected PR metadata.
// Output: Assertions for the branch and title rules.

import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyPrPolicy } from './verify-pr-policy.mjs';
test('team task branches target main', () =>
    assert.deepEqual(
        verifyPrPolicy({
            head: 'feature/life/LIFE-205-premium-form',
            base: 'main',
            title: 'feat(life): add premium fields',
        }),
        [],
    ));
test('release fixes accepted; feature rejected', () => {
    assert.deepEqual(
        verifyPrPolicy({
            head: 'fix/backend/INS-301-validation',
            base: 'release/1.0',
            title: 'fix(backend): validate currency',
        }),
        [],
    );
    assert.equal(
        verifyPrPolicy({
            head: 'feature/life/INS-302',
            base: 'release/1.0',
            title: 'feat(life): add a product',
        }).length,
        1,
    );
});
test('reject permanent team branches and invalid titles', () =>
    assert.equal(
        verifyPrPolicy({ head: 'team/life', base: 'develop', title: 'V6 implementation' }).length,
        3,
    ));

test('requires meaningful commit scope', () =>
    assert.equal(
        verifyPrPolicy({
            head: 'fix/backend/INS-301',
            base: 'main',
            title: 'fix: validate currency',
        }).length,
        1,
    ));
