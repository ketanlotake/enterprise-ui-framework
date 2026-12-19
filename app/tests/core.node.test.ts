import { screenPresentation } from '#app/configuration/snapshot.ts';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolveApplicationConfiguration } from '#app/tests/configuration-fixture.ts';
import assert from 'node:assert/strict';
import { resolveComposition } from '#framework/configuration/composition.ts';
import { scopeKey, can, toBrowserContext, type AppContext } from '#app/configuration/index.ts';
test('scope keys isolate tenants, products and users', () => {
    const ctx: AppContext = {
        tenantId: 'alpha',
        productId: 'life',
        userId: 'alice',
        locale: 'en',
        permissions: ['customer:read'],
    };
    assert.notDeepEqual(scopeKey(ctx), scopeKey({ ...ctx, tenantId: 'beta' }));
    assert.notDeepEqual(scopeKey(ctx), scopeKey({ ...ctx, productId: 'health' }));
    assert.notDeepEqual(scopeKey(ctx), scopeKey({ ...ctx, userId: 'bob' }));
    assert.equal(can(ctx, 'application:create'), false);
});

import {
    createApiExecutor,
    requestTrace,
    RequestError,
    readJson,
} from '#framework/request-pipeline/index.ts';

const handler = createApiExecutor(
    {
        resolve: async (_request, params) => ({
            tenantId: params.tenant as AppContext['tenantId'],
            productId: 'life',
            userId: params.tenant,
            locale: 'en',
            permissions: params.tenant === 'alpha' ? ['customer:read'] : [],
        }),
        sameOrigin: () => true,
    },
    () => 502,
);
test('concurrent execution keeps request context and async trace isolated', async () => {
    const execute = createApiExecutor(
        {
            resolve: async (_request, params) => ({
                tenantId: params.tenant as AppContext['tenantId'],
                productId: 'life',
                userId: params.tenant,
                locale: 'en',
                permissions: ['customer:read'],
            }),
            sameOrigin: () => true,
        },
        () => 502,
    );
    const api = execute({
        permission: 'customer:read',
        parse: async () => undefined,
        execute: async (ctx) => {
            await new Promise((resolve) => setTimeout(resolve, ctx.tenantId === 'alpha' ? 10 : 1));
            assert.equal(requestTrace.getStore()?.requestId, ctx.requestId);
            return { user: ctx.userId, requestId: ctx.requestId };
        },
    });
    const [a, b] = await Promise.all(
        ['alpha', 'beta'].map((tenant) =>
            api(new Request('http://localhost/test'), {
                params: Promise.resolve({ tenant, product: 'life' }),
            }),
        ),
    );
    assert.ok(a && b);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal((await a.json()).user, 'alpha');
    assert.equal((await b.json()).user, 'beta');
    assert.notEqual(a.headers.get('X-Request-ID'), b.headers.get('X-Request-ID'));
    assert.equal(requestTrace.getStore(), undefined);
});
test('access denial occurs before parsing or service execution', async () => {
    const api = handler({
        permission: 'customer:read',
        parse: async () => {
            throw new Error('must not parse');
        },
        execute: async () => {
            throw new Error('must not execute');
        },
    });
    const response = await api(new Request('http://localhost/test'), {
        params: Promise.resolve({ tenant: 'beta', product: 'life' }),
    });
    assert.equal(response.status, 403);
});
test('bounded JSON rejects oversized or malformed input', async () => {
    const request = (body: string) =>
        new Request('http://localhost/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
        });
    assert.deepEqual(await readJson(request('{"a":1}')), { a: 1 });
    await assert.rejects(
        () => readJson(request('not json')),
        (e: unknown) => e instanceof RequestError && e.status === 400,
    );
    await assert.rejects(
        () => readJson(request('{"a":1}'), 2),
        (e: unknown) => e instanceof RequestError && e.status === 413,
    );
});

test('access revision affects workspace key', () => {
    const ctx: AppContext = {
        tenantId: 'alpha',
        productId: 'life',
        userId: 'alice',
        locale: 'en',
        permissions: ['customer:read'],
    };
    assert.notDeepEqual(scopeKey(ctx), scopeKey({ ...ctx, permissions: ['application:create'] }));
});
test('100 concurrent requests keep their individual scope', async () => {
    const define = createApiExecutor(
        {
            resolve: async (request, params) => ({
                tenantId: params.tenant as AppContext['tenantId'],
                productId: 'life',
                userId: new URL(request.url).searchParams.get('id')!,
                locale: 'en',
                permissions: ['customer:read'],
            }),
            sameOrigin: () => true,
        },
        () => 502,
    );
    const api = define({
        permission: 'customer:read',
        parse: async () => undefined,
        execute: async (ctx) => {
            await new Promise((resolve) => setTimeout(resolve, Number(ctx.userId) % 5));
            assert.equal(requestTrace.getStore()?.requestId, ctx.requestId);
            return { user: ctx.userId, tenant: ctx.tenantId };
        },
    });
    const responses = await Promise.all(
        Array.from({ length: 100 }, (_, i) =>
            api(new Request(`http://localhost/test?id=${i}`), {
                params: Promise.resolve({ tenant: i % 2 ? 'beta' : 'alpha', product: 'life' }),
            }),
        ),
    );
    assert.equal(new Set(responses.map((r) => r.headers.get('X-Request-ID'))).size, 100);
    for (const [i, r] of responses.entries()) {
        assert.equal(r.status, 200);
        assert.deepEqual(await r.json(), { user: String(i), tenant: i % 2 ? 'beta' : 'alpha' });
    }
});

import {
    TENANTS,
    PRODUCTS,
    resolveTenantPolicy,
    tenantPath,
    rootTenant,
} from '#app/configuration/index.ts';
import { createAdmissionGate, AdmissionError } from '#framework/http-client/admission.ts';
test('four roots and 32 children, 72 combinations resolve deterministically', () => {
    assert.equal(TENANTS.length, 36);
    assert.equal(TENANTS.filter((t) => tenantPath(t).length === 1).length, 4);
    assert.equal(TENANTS.filter((t) => rootTenant(t) === 'delta').length, 33);
    for (const t of TENANTS)
        for (const p of PRODUCTS) {
            const policy = resolveTenantPolicy(t, p);
            assert.deepEqual(policy, resolveTenantPolicy(t, p));
            assert.ok(Object.isFrozen(policy.coverageOptions));
            assert.ok(Object.isFrozen(policy.brand));
        }
    assert.throws(() => tenantPath('delta-33'));
    assert.throws(() => tenantPath('__proto__'));
});
test('parent and child product inheritance, required fields and scope isolation', () => {
    assert.deepEqual(tenantPath('delta-12'), ['delta', 'delta-12']);
    const life = resolveTenantPolicy('delta-12', 'life'),
        health = resolveTenantPolicy('delta-12', 'health');
    assert.deepEqual(life.coverageOptions, ['20m']);
    assert.equal(life.employerRequired, true);
    assert.equal(life.submitLabel, 'Send for review');
    assert.equal(life.brand.primary, '#7c3aed');
    assert.deepEqual(health.coverageOptions, ['standard', 'premium']);
    assert.equal(health.employerRequired, false);
    assert.deepEqual(resolveTenantPolicy('delta-13', 'life').coverageOptions, ['10m', '20m']);
    assert.deepEqual(resolveTenantPolicy('delta-20', 'health').coverageOptions, ['premium']);
    const ctx: AppContext = {
        tenantId: 'delta-12',
        productId: 'life',
        userId: 'alice',
        locale: 'en',
        permissions: ['customer:read'],
    };
    assert.notDeepEqual(scopeKey(ctx), scopeKey({ ...ctx, tenantId: 'delta-13' }));
});
test('admission protects sibling and unrelated tenants; release is idempotent', () => {
    const gate = createAdmissionGate({ global: 3, parent: 2, tenant: 1 });
    const a = gate.acquire('delta', 'delta-12');
    assert.throws(
        () => gate.acquire('delta', 'delta-12'),
        (e: unknown) => e instanceof AdmissionError && e.status === 429,
    );
    const b = gate.acquire('delta', 'delta-13');
    assert.throws(
        () => gate.acquire('delta', 'delta-14'),
        (e: unknown) => e instanceof AdmissionError && e.status === 429,
    );
    const c = gate.acquire('alpha', 'alpha');
    assert.throws(
        () => gate.acquire('beta', 'beta'),
        (e: unknown) => e instanceof AdmissionError && e.status === 503,
    );
    a();
    a();
    b();
    c();
    assert.equal(gate.active(), 0);
    const d = gate.acquire('delta', 'delta-12');
    d();
    assert.equal(gate.active(), 0);
});
test('API reports timing and overload without retrying the operation', async () => {
    const api = handler({
        permission: 'customer:read',
        parse: async () => undefined,
        execute: async () => {
            throw new RequestError(429);
        },
    });
    const response = await api(new Request('http://localhost/test'), {
        params: Promise.resolve({ tenant: 'alpha', product: 'life' }),
    });
    assert.equal(response.status, 429);
    assert.equal(response.headers.get('Retry-After'), '1');
    assert.match(response.headers.get('Server-Timing') ?? '', /^app;dur=/);
});

import {
    beginReview,
    canSubmit,
    finishReview,
    type ReviewState,
} from '#app/processes/application/workflow.ts';
test('review snapshots are independent and only confirmed non-pending drafts can submit', () => {
    const source = { name: 'First', coverage: '20m' };
    const first = beginReview(source);
    source.name = 'Changed';
    const second = beginReview(source);
    assert.equal(first.step, 'confirmation');
    if (first.step !== 'confirmation' || second.step !== 'confirmation')
        throw new Error('Review required');
    assert.equal(first.snapshot.name, 'First');
    assert.equal(second.snapshot.name, 'Changed');
    assert.ok(Object.isFrozen(first.snapshot));
    assert.equal(canSubmit(first, false, false), false);
    assert.equal(canSubmit(first, true, true), false);
    assert.equal(canSubmit(first, true, false), true);
    const complete = finishReview(first, 'receipt-1');
    assert.equal(complete.step, 'completion');
    assert.equal(canSubmit(complete, true, false), false);
    assert.throws(() =>
        finishReview({ step: 'registration' } as ReviewState<typeof source>, 'receipt-2'),
    );
    assert.throws(() => finishReview(first, ''));
});

import { screenIdentities as SCREEN_CATALOGUE } from '#app/screens/catalogue/identities.ts';
import { createHierarchy } from '#framework/configuration/index.ts';
test('screen catalogue is unique and sequential from A101', () => {
    assert.deepEqual(
        SCREEN_CATALOGUE.slice(0, 5).map((s) => s.id),
        ['A101', 'A102', 'A103', 'A104', 'A105'],
    );
    assert.equal(new Set(SCREEN_CATALOGUE.map((s) => s.id)).size, SCREEN_CATALOGUE.length);
    for (const screen of SCREEN_CATALOGUE) assert.ok(screen.folder.startsWith(screen.id + '-'));
});
test('generic hierarchy rejects cycles and unknown parents', () => {
    assert.throws(() => createHierarchy({ a: { parentId: 'b' }, b: { parentId: 'a' } }));
    assert.throws(() => createHierarchy({ a: { parentId: 'missing' } }));
    const hierarchy = createHierarchy({ a: { parentId: undefined }, b: { parentId: 'a' } });
    assert.deepEqual(hierarchy.path('b'), ['a', 'b']);
    assert.ok(Object.isFrozen(hierarchy.path('b')));
});

import { resolveComponentConfiguration } from '#framework/configuration/index.ts';
test('component presentation inherits per property with child product last', () => {
    const id = 'A101.field.currency';
    const layers = [
        { components: { [id]: { label: 'Currency', description: 'Default' } } },
        { productId: 'life', components: { [id]: { label: 'Policy currency' } } },
        { tenantId: 'delta', components: { [id]: { description: 'Parent' } } },
        {
            tenantId: 'delta',
            productId: 'life',
            components: { [id]: { label: 'Contract currency' } },
        },
        { tenantId: 'delta-12', components: { [id]: { description: 'Child' } } },
        {
            tenantId: 'delta-12',
            productId: 'life',
            components: { [id]: { label: 'Branch currency' } },
        },
    ];
    const a = resolveComponentConfiguration(layers, { tenantId: 'delta-12', productId: 'life' }, [
        'delta',
        'delta-12',
    ]);
    assert.deepEqual(a[id], { label: 'Branch currency', description: 'Child' });
    const b = resolveComponentConfiguration(layers, { tenantId: 'delta-13', productId: 'life' }, [
        'delta',
        'delta-13',
    ]);
    assert.deepEqual(b[id], { label: 'Contract currency', description: 'Parent' });
    assert.ok(Object.isFrozen(a[id]));
    assert.throws(() =>
        resolveComponentConfiguration(layers, { tenantId: 'delta-12', productId: 'life' }, [
            'delta',
        ]),
    );
});

import { configuredDefaults, configuredFieldIssues } from '#framework/configuration/index.ts';
test('configured constraints inherit and cannot widen', () => {
    const id = 'A101.field.currency';
    const layers = [
        { productId: 'life', components: { [id]: { options: ['USD', 'AUD'], required: true } } },
        {
            tenantId: 'delta',
            components: { [id]: { options: ['AUD', 'JPY'], required: false, defaultValue: 'AUD' } },
        },
    ];
    const config = resolveComponentConfiguration(layers, { tenantId: 'delta', productId: 'life' }, [
        'delta',
    ]);
    assert.deepEqual(config[id]?.options, ['AUD']);
    assert.equal(config[id]?.required, true);
    assert.deepEqual(configuredDefaults({ currency: '' }, config, 'A101'), { currency: 'AUD' });
    assert.equal(configuredFieldIssues({ currency: 'JPY' }, config, 'A101').length, 1);
    assert.equal(configuredFieldIssues({ currency: 'AUD' }, config, 'A101').length, 0);
    assert.equal(configuredFieldIssues({ currency: '' }, config, 'A101').length, 1);
});

import {
    resolveTemplateConfiguration,
    orderTemplateSections,
} from '#framework/configuration/templates.ts';
import {
    resolveScreenConfiguration,
    resolveScreenTemplate,
    templateDefinitions,
    type TemplateScreenId,
} from '#app/configuration/catalogue/screen-resolver.ts';
test('template inheritance across all scopes and screens is immutable and deterministic', async () => {
    for (const tenant of TENANTS)
        for (const product of PRODUCTS)
            for (const screen of Object.keys(templateDefinitions) as TemplateScreenId[]) {
                const result = await resolveScreenTemplate(tenant, product, screen);
                assert.ok(
                    (templateDefinitions[screen].ids as readonly string[]).includes(
                        result.templateId,
                    ),
                );
                assert.deepEqual(result, await resolveScreenTemplate(tenant, product, screen));
                assert.ok(Object.isFrozen(result));
                assert.ok(Object.isFrozen(result.sectionOrder));
            }
    assert.equal(
        (await resolveScreenTemplate('alpha', 'life', 'A101')).templateId,
        'registration-two-column',
    );
    assert.equal(
        (await resolveScreenTemplate('delta-13', 'life', 'A101')).templateId,
        'registration-single-column',
    );
    assert.equal(
        (await resolveScreenTemplate('delta-12', 'health', 'A101')).templateId,
        'registration-single-column',
    );
    assert.equal(
        (await resolveScreenTemplate('delta-12', 'life', 'A101')).templateId,
        'registration-tabbed',
    );
    assert.equal(
        (await resolveScreenTemplate('delta-12', 'life', 'A103')).templateId,
        'completion-wide',
    );
});
test('template patches use closest scope, validate IDs and never remove required sections', () => {
    const scope = { tenantId: 'child', productId: 'life' },
        ancestry = ['parent', 'child'],
        ids = ['a', 'b', 'c'];
    const layers = [
        { screens: { A101: { templateId: 'a', showProgress: false } } },
        { productId: 'life', screens: { A101: { templateId: 'b' } } },
        { tenantId: 'parent', productId: 'life', screens: { A101: { templateId: 'c' } } },
        { tenantId: 'child', screens: { A101: { templateId: 'a', sectionOrder: ['b'] } } },
    ];
    const result = resolveTemplateConfiguration(layers, scope, ancestry, 'A101', 'a', ids, [
        'a',
        'b',
        'c',
    ]);
    assert.equal(result.templateId, 'a');
    assert.equal(result.showProgress, false);
    assert.deepEqual(
        orderTemplateSections([{ id: 'a' }, { id: 'b' }, { id: 'c' }], result.sectionOrder).map(
            (x) => x.id,
        ),
        ['b', 'a', 'c'],
    );
    assert.throws(
        () =>
            resolveTemplateConfiguration(
                [{ screens: { A101: { templateId: 'wrong' } } }],
                scope,
                ancestry,
                'A101',
                'a',
                ids,
            ),
        /Invalid template property/,
    );
    assert.throws(
        () => resolveTemplateConfiguration(layers, scope, ['parent'], 'A101', 'a', ids),
        /ancestry/,
    );
    assert.throws(
        () =>
            resolveTemplateConfiguration(
                [layers[0]!, layers[0]!],
                scope,
                ancestry,
                'A101',
                'a',
                ids,
            ),
        /Duplicate/,
    );
});

import { selectScopedLayers, configurationKey } from '#framework/configuration/index.ts';
import { resolvePageConfiguration, resolvePresentation } from '#app/configuration/index.ts';
import { resolveApplicationEntry, resolveApplicationScreen } from '#app/tests/process-fixture.ts';
import { loadAllScreenRules, loadScreenRules } from '#app/configuration/catalogue/scope-rules.ts';
import { lifeDesignFields, policySummaryFields } from '#app/products/life/metadata.ts';
import { lifeDesignDefaults } from '#app/products/life/client/model.ts';
test('screen indexes match independent unindexed descriptor resolution for every scope', async () => {
    for (const screen of Object.keys(templateDefinitions) as TemplateScreenId[]) {
        const def = templateDefinitions[screen];
        const patches = (await loadAllScreenRules(screen)).map(({ when, apply }) => ({
            tenantId: when.tenantId ?? when.tenantGroup,
            productId: when.productId,
            ...apply,
        }));
        const components = patches.flatMap((p) =>
            p.components
                ? [
                      {
                          tenantId: p.tenantId,
                          productId: p.productId,
                          components: Object.fromEntries(
                              Object.entries(p.components)
                                  .filter(([, value]) => value !== undefined)
                                  .map(([id, value]) => [screen + '.' + id, value!]),
                          ),
                      },
                  ]
                : [],
        );
        const templates = [
            { screens: { [screen]: { templateId: def.ids[0] } } },
            ...patches.flatMap((p) =>
                p.template
                    ? [
                          {
                              tenantId: p.tenantId,
                              productId: p.productId,
                              screens: { [screen]: p.template },
                          },
                      ]
                    : [],
            ),
        ];
        for (const tenantId of TENANTS)
            for (const productId of PRODUCTS) {
                const scope = { tenantId, productId },
                    ancestry = tenantPath(tenantId);
                assert.deepEqual(
                    await resolvePresentation(tenantId, productId, screen),
                    resolveComponentConfiguration(components, scope, ancestry),
                );
                assert.deepEqual(
                    await resolveScreenTemplate(tenantId, productId, screen),
                    resolveTemplateConfiguration(
                        templates,
                        scope,
                        ancestry,
                        screen,
                        def.ids[0],
                        def.ids,
                        def.sections,
                    ),
                );
            }
    }
});
test('authorized route snapshots contain only requested scope and workflow screens', async () => {
    const scope = { tenantId: 'delta-12', productId: 'life' } as const;
    const application = await resolveApplicationConfiguration(scope);
    const page = await resolvePageConfiguration(scope, 'A105');
    assert.deepEqual(application, await resolveApplicationConfiguration(scope));
    assert.notEqual(application, await resolveApplicationConfiguration(scope));
    assert.notEqual(page, await resolvePageConfiguration(scope, 'A105'));
    assert.deepEqual(Object.keys(application.templates), ['A101', 'A102', 'A103']);
    assert.equal(application.templates.A101.templateId, 'registration-tabbed');
    assert.ok(Object.keys(application.components).every((id) => /^A10[123]\./.test(id)));
    assert.ok(Object.keys(screenPresentation(page)).every((id) => id.startsWith('A105.')));
    assert.equal(screenPresentation(page)['A105.field.filter']?.label, 'Search policyholders');
    assert.ok(Object.isFrozen(application.components));
    assert.deepEqual(JSON.parse(JSON.stringify(page)).scope, scope);
    assert.equal(Object.getPrototypeOf(screenPresentation(page)), Object.prototype);
    await assert.rejects(
        () => resolveApplicationConfiguration({ tenantId: 'unknown', productId: 'life' }),
        /Unknown/,
    );
    console.log(
        'Delta-12 Life workflow JSON bytes:',
        Buffer.byteLength(JSON.stringify(application)),
        'A105 JSON bytes:',
        Buffer.byteLength(JSON.stringify(page)),
    );
});
test('indexed lookup handles thousands of independent layers without scanning unrelated scopes', () => {
    const index = new Map<string, number>();
    for (let t = 0; t < 500; t++)
        for (let p = 0; p < 20; p++) index.set(configurationKey('t' + t, 'p' + p), t * 20 + p);
    const started = performance.now();
    for (let t = 0; t < 500; t++)
        for (let p = 0; p < 20; p++) {
            const scope = { tenantId: 't' + t, productId: 'p' + p };
            assert.deepEqual(selectScopedLayers(index, scope, [scope.tenantId]), [t * 20 + p]);
        }
    console.log('Synthetic 10,000-layer/lookup test ms:', (performance.now() - started).toFixed(2));
});

test('scope index keys distinguish wildcard, delimiters and arbitrary IDs', () => {
    assert.notEqual(configurationKey(undefined, 'life'), configurationKey('~', 'life'));
    assert.notEqual(configurationKey('a|b', 'c'), configurationKey('a', 'b|c'));
});

import { createTimings } from '#framework/request-pipeline/timing.ts';
test('request stage timing records independent success/failure and total durations', async () => {
    let now = 0;
    const one = createTimings(() => now),
        two = createTimings(() => now);
    await one.measure('access', async () => {
        now += 5;
    });
    assert.throws(() =>
        one.measureSync('parse', () => {
            now += 3;
            throw Error('invalid');
        }),
    );
    assert.equal(one.header(), 'app;dur=8.0, access;dur=5.0, parse;dur=3.0');
    assert.deepEqual(two.snapshot(), {});
});

test('structural composition adds, replaces, moves and removes optional sections without changing the base', () => {
    const base = [
        { id: 'party', renderer: 'common' },
        { id: 'optional', renderer: 'optional' },
    ] as const;
    const registry = {
        party: ['common', 'variant'],
        optional: ['optional'],
        extra: ['extra'],
    } as const;
    const result = resolveComposition(
        registry,
        base,
        [
            { kind: 'add', id: 'extra', renderer: 'extra', after: 'party' },
            { kind: 'replace', id: 'party', renderer: 'variant' },
            { kind: 'move', id: 'extra', after: null },
            { kind: 'remove', id: 'optional' },
        ],
        ['party'],
    );
    assert.deepEqual(result, [
        { id: 'extra', renderer: 'extra' },
        { id: 'party', renderer: 'variant' },
    ]);
    assert.deepEqual(base, [
        { id: 'party', renderer: 'common' },
        { id: 'optional', renderer: 'optional' },
    ]);
    assert.ok(Object.isFrozen(result));
    assert.ok(Object.isFrozen(result[0]));
});
test('structural composition rejects missing required sections, unknown IDs, incompatible renderers, anchors and duplicates', () => {
    const base = [{ id: 'party', renderer: 'common' }] as const;
    const registry = { party: ['common'], extra: ['extra'] } as const;
    assert.throws(
        () => resolveComposition(registry, base, [{ kind: 'remove', id: 'party' }], ['party']),
        /required/i,
    );
    assert.throws(
        () =>
            resolveComposition(
                registry,
                base,
                [{ kind: 'add', id: 'party', renderer: 'common', after: null }],
                [],
            ),
        /duplicate/i,
    );
    assert.throws(
        () =>
            resolveComposition(
                registry,
                base,
                [{ kind: 'add', id: 'unknown', renderer: 'extra', after: null }],
                [],
            ),
        /unknown/i,
    );
    assert.throws(
        () =>
            resolveComposition(
                registry,
                base,
                [{ kind: 'replace', id: 'party', renderer: 'extra' }],
                [],
            ),
        /renderer/i,
    );
    assert.throws(
        () =>
            resolveComposition(
                registry,
                base,
                [{ kind: 'move', id: 'party', after: 'unknown' }],
                [],
            ),
        /anchor|unknown/i,
    );
});
test('authorized compositions are complete, scoped and deterministic across every tenant/product', async () => {
    for (const tenantId of TENANTS)
        for (const productId of PRODUCTS) {
            const scope = { tenantId, productId };
            const { composition } = await resolveApplicationConfiguration(scope);
            const repeated = await resolveApplicationConfiguration(scope);
            assert.deepEqual(composition, repeated.composition);
            assert.ok(Object.isFrozen(composition));
            assert.ok(Object.isFrozen(composition.A101));
            for (const screen of ['A101', 'A102'] as const) {
                const sections = composition[screen];
                const ids = sections.map((section) => section.id);
                assert.equal(new Set(ids).size, ids.length);
                for (const id of [
                    'section.contractor',
                    'section.insured',
                    'section.agent',
                    'section.payment',
                    'coverage',
                ])
                    assert.ok(ids.includes(id));
                assert.equal(
                    ids.includes(
                        screen === 'A101' ? 'section.productFields' : 'section.productDesign',
                    ),
                    productId === 'life',
                );
            }
            const coverage = composition.A101.find(
                (section) => section.id === 'coverage',
            )!.renderer;
            assert.equal(
                coverage,
                productId === 'life'
                    ? 'coverage.life'
                    : tenantId === 'delta-20'
                      ? 'coverage.health.delta20'
                      : 'coverage.health',
            );
        }
});

import { getProductDefinition, productRegistrations } from '#app/products/registry.ts';
import { standardProductComposition } from '#app/configuration/catalogue/composition.ts';
import { assertComponentId } from '#app/configuration/catalogue/component-ids.ts';
test('registered product metadata owns compatibility, required sections and presentation IDs', async () => {
    assert.deepEqual(Object.keys(productRegistrations), PRODUCTS);
    assert.throws(() => getProductDefinition('not-registered'), /Unknown/);
    for (const productId of PRODUCTS) {
        const def = getProductDefinition(productId);
        for (const screen of ['A101', 'A102'] as const) {
            const configuration = await resolveApplicationConfiguration({
                tenantId: 'alpha',
                productId,
            });
            const plan = configuration.composition[screen];
            const standard = standardProductComposition(productId, def, screen);
            for (const id of standard.requiredSections)
                assert.ok(plan.some((section) => section.id === id));
            const registry = standard.registry;
            for (const section of plan)
                assert.ok(
                    (registry as Record<string, readonly string[]>)[section.id]?.includes(
                        section.renderer,
                    ),
                );
        }
    }
    assert.throws(() => assertComponentId('A101.field.unregistered'), /Unknown/);
});

test('framework field configuration works with arbitrary screen identifiers and never falls back to another screen', () => {
    const scope = { tenantId: 't', productId: 'p' };
    const configuration = resolveComponentConfiguration(
        [
            {
                components: {
                    'Registration.field.code': {
                        defaultValue: 'X',
                        required: true,
                        options: ['X'],
                    },
                    'B205.field.code': { defaultValue: 'Y', required: true, options: ['Y'] },
                },
            },
        ],
        scope,
        ['t'],
    );
    assert.deepEqual(configuredDefaults({ code: '' }, configuration, 'Registration'), {
        code: 'X',
    });
    assert.deepEqual(configuredDefaults({ code: '' }, configuration, 'B205'), { code: 'Y' });
    assert.deepEqual(configuredDefaults({ code: '' }, configuration, 'Other'), { code: '' });
    assert.equal(configuredFieldIssues({ code: 'X' }, configuration, 'Registration').length, 0);
    assert.equal(configuredFieldIssues({ code: 'X' }, configuration, 'B205').length, 1);
    assert.equal(configuredFieldIssues({ code: 'X' }, configuration, 'Other').length, 0);
});

import { tenantCatalogue } from '#app/configuration/catalogue/index.ts';
test('screen-owned rules preserve explicit tenant-group and product composition', async () => {
    assert.equal('presentation' in tenantCatalogue.tenants.delta, false);
    assert.equal('presentation' in tenantCatalogue.tenants['delta-12'], false);
    const life = await resolveApplicationConfiguration({ tenantId: 'delta-12', productId: 'life' });
    assert.equal(life.components['A101.field.agentCode']?.label, 'Advisor code');
    assert.equal(life.components['A101.field.lifeDesign.currency']?.defaultValue, 'AUD');
    assert.equal(life.templates.A101.templateId, 'registration-tabbed');
    assert.equal(life.templates.A103.templateId, 'completion-wide');
    assert.equal(
        (await resolveScreenTemplate('delta-12', 'health', 'A101')).templateId,
        'registration-single-column',
    );
    const health = await resolveApplicationConfiguration({
        tenantId: 'delta-20',
        productId: 'health',
    });
    assert.equal(
        health.composition.A101.find((x) => x.id === 'coverage')?.renderer,
        'coverage.health.delta20',
    );
});
test('screen-local resolution cannot expose another screen and rejects unknown IDs', async () => {
    for (const tenantId of TENANTS)
        for (const productId of PRODUCTS)
            for (const id of Object.keys(templateDefinitions) as TemplateScreenId[]) {
                assert.ok(
                    Object.keys(await resolvePresentation(tenantId, productId, id)).every((key) =>
                        key.startsWith(id + '.'),
                    ),
                );
            }
    await assert.rejects(
        () => resolvePresentation('alpha', 'life', 'not-registered' as TemplateScreenId),
        /Unknown screen/,
    );
    assertComponentId('A101.field.lifeDesign.currency');
    assertComponentId('A102.row.lifeDesign.currency');
    assert.throws(() => assertComponentId('A103.field.lifeDesign.currency'), /Unknown/);
});

test('a minimal compatible product inherits all common sections without a screen registry', () => {
    const minimal = { businessRules: { coverageOptions: ['domestic', 'international'] } };
    const registration = standardProductComposition('travel', minimal, 'A101');
    const confirmation = standardProductComposition('travel', minimal, 'A102');
    assert.deepEqual(
        resolveComposition(
            registration.registry,
            registration.base,
            [],
            registration.requiredSections,
        ).map((x) => x.id),
        ['section.contractor', 'section.insured', 'section.agent', 'section.payment', 'coverage'],
    );
    assert.equal(registration.base.at(-1)?.renderer, 'coverage.travel');
    assert.equal(confirmation.base.at(-1)?.renderer, 'coverage.summary');
    const design = standardProductComposition('travel', { ...minimal, design: true }, 'A101');
    assert.ok(design.requiredSections.includes('section.productFields'));
    assert.throws(
        () =>
            resolveComposition(
                design.registry,
                design.base,
                [{ kind: 'remove', id: 'section.productFields' }],
                design.requiredSections,
            ),
        /Required/,
    );
});
import {
    buildProductTenantRestrictions,
    productAllowsTenant,
} from '#app/configuration/eligibility.ts';
import { eligibleProducts, supportsScope } from '#app/configuration/scope.ts';
test('restricted product availability is exact, validated and defaults to existing scopes', () => {
    const basic = { businessRules: { coverageOptions: ['standard'] } };
    const restrictions = buildProductTenantRestrictions(['alpha', 'beta', 'beta-child'], {
        common: basic,
        travel: { ...basic, allowedTenants: ['beta'] },
        disabled: { ...basic, allowedTenants: [] },
    });
    assert.equal(productAllowsTenant(restrictions, 'beta', 'travel'), true);
    assert.equal(productAllowsTenant(restrictions, 'alpha', 'travel'), false);
    assert.equal(productAllowsTenant(restrictions, 'beta-child', 'travel'), false);
    assert.equal(productAllowsTenant(restrictions, 'alpha', 'common'), true);
    assert.equal(productAllowsTenant(restrictions, 'beta', 'disabled'), false);
    assert.throws(
        () =>
            buildProductTenantRestrictions(['beta'], {
                travel: { ...basic, allowedTenants: ['unknown'] },
            }),
        /Invalid allowed tenants/,
    );
    assert.throws(
        () =>
            buildProductTenantRestrictions(['beta'], {
                travel: { ...basic, allowedTenants: ['beta', 'beta'] },
            }),
        /Invalid allowed tenants/,
    );
    for (const tenant of TENANTS) assert.deepEqual(eligibleProducts(tenant), PRODUCTS);
    assert.equal(supportsScope('unknown', 'life'), false);
    assert.equal(supportsScope('beta', 'unknown'), false);
});

import {
    startApplication,
    applicationTransition,
    applyCommittedApplicationTransition,
    restoreApplication,
    applicationProgress,
} from '#app/processes/application/workflow.ts';
test('workflow owns typed navigation, ignores stale receipt and protects completed review', () => {
    const initial = startApplication<{ name: string }>();
    assert.equal(applicationTransition(initial, { type: 'DETAILS' }), initial);
    const review = applicationTransition(initial, {
        type: 'NEXT',
        data: { name: 'Example' },
    });
    assert.equal(review.review.step, 'confirmation');
    if (review.review.step !== 'confirmation') throw Error('Expected review');
    const stale = applicationTransition(review, {
        type: 'SUBMISSION_RESULT',
        result: { status: 'success', receipt: { id: 'receipt' } },
        snapshot: { name: 'Example' },
    });
    assert.equal(stale, review);
    const invalid = applicationTransition(review, {
        type: 'SUBMISSION_RESULT',
        result: { status: 'success', receipt: { id: ' ' } },
        snapshot: review.review.snapshot,
    });
    assert.equal(invalid.review.step, 'confirmation');
    assert.equal(invalid.submissionUnconfirmed, true);
    const failure = applicationTransition(review, {
        type: 'SUBMISSION_RESULT',
        result: { status: 'unconfirmed' },
        snapshot: review.review.snapshot,
    });
    assert.equal(failure.review, review.review);
    assert.equal(failure.submissionUnconfirmed, true);
    const complete = applicationTransition(failure, {
        type: 'SUBMISSION_RESULT',
        result: { status: 'success', receipt: { id: 'receipt' } },
        snapshot: review.review.snapshot,
    });
    assert.equal(complete.review.step, 'completion');
    assert.equal(applicationTransition(complete, { type: 'BACK' }), complete);
    const details = applicationTransition(complete, { type: 'DETAILS' });
    assert.equal(details.showReceiptDetails, true);
    assert.equal(applicationTransition(details, { type: 'BACK' }).showReceiptDetails, false);
    assert.equal(
        applicationTransition(review, { type: 'BACK', sectionId: 'section.example' }).review.step,
        'registration',
    );
});

test('restore authoritative workflow checkpoint and protect completed receipt details', () => {
    const model = { name: 'Saved model' };
    assert.equal(restoreApplication({ screenId: 'A101', model }).review.step, 'registration');
    const review = restoreApplication({ screenId: 'A102', model });
    assert.equal(review.review.step, 'confirmation');
    assert.deepEqual(review.review.step === 'confirmation' && review.review.snapshot, model);
    assert.throws(() => restoreApplication({ screenId: 'A103', model }), /receipt/i);
    assert.throws(
        () => restoreApplication({ screenId: 'A101', model, receiptId: 'receipt' }),
        /receipt/i,
    );
    const completion = restoreApplication({ screenId: 'A103', model, receiptId: 'receipt' });
    assert.equal(completion.review.step, 'completion');
    assert.equal(completion.showReceiptDetails, false);
    const details = restoreApplication({ screenId: 'A102', model, receiptId: 'receipt' });
    assert.equal(details.review.step, 'completion');
    assert.equal(details.showReceiptDetails, true);
    // BACK from receipt details returns to the receipt; it can never reopen registration.
    const back = applicationTransition(details, { type: 'BACK' });
    assert.equal(back.review.step, 'completion');
    assert.equal(back.showReceiptDetails, false);
    assert.equal(applicationTransition(completion, { type: 'BACK' }), completion);
});

test('committed application destinations are accepted only with compatible workflow state', () => {
    const initial = startApplication<{ name: string }>();
    const next = { type: 'NEXT', data: { name: 'Example' } } as const;
    assert.throws(() => applyCommittedApplicationTransition(initial, next, 'A103'), /Ineligible/);
    assert.throws(() => applyCommittedApplicationTransition(initial, next, 'A101'), /Ineligible/);
    assert.throws(
        () => applyCommittedApplicationTransition(initial, { ...next, screenId: 'A103' }, 'A102'),
        /Ineligible/,
    );
    const review = applyCommittedApplicationTransition(initial, next, 'A102');
    assert.equal(review.review.step, 'confirmation');
    if (review.review.step !== 'confirmation') throw Error('Expected review');
    assert.throws(
        () => applyCommittedApplicationTransition(review, { type: 'BACK' }, 'A102'),
        /Ineligible/,
    );
    assert.equal(
        applyCommittedApplicationTransition(review, { type: 'BACK' }, 'A101').review.step,
        'registration',
    );
    const submission = {
        type: 'SUBMISSION_RESULT',
        result: { status: 'success', receipt: { id: 'receipt' } },
        snapshot: review.review.snapshot,
    } as const;
    assert.throws(
        () => applyCommittedApplicationTransition(review, submission, 'A102'),
        /Ineligible/,
    );
    assert.throws(
        () =>
            applyCommittedApplicationTransition(
                review,
                { ...submission, snapshot: { name: 'Stale' } },
                'A103',
            ),
        /Ineligible/,
    );
    const complete = applyCommittedApplicationTransition(review, submission, 'A103');
    const details = applyCommittedApplicationTransition(complete, { type: 'DETAILS' }, 'A102');
    assert.equal(details.showReceiptDetails, true);
    assert.throws(
        () => applyCommittedApplicationTransition(details, { type: 'BACK' }, 'A101'),
        /Ineligible/,
    );
    assert.equal(
        applyCommittedApplicationTransition(details, { type: 'BACK' }, 'A103').showReceiptDetails,
        false,
    );
});

import { selectTransition } from '#framework/screen-engine/workflow-transition.ts';
import {
    resolveConditionalPresentation,
    evaluatePresentationCondition,
    componentTreeIds,
    componentEventAction,
    mergeComponentEvents,
    validateComponentEvents,
    type ComponentEventBinding,
    configuredField,
    type ConditionalPresentationSpec,
} from '#framework/configuration/index.ts';
test('ordered workflow guards choose a destination from validated response, or no match', () => {
    type Result = { medical: boolean; manual: boolean; eligible: boolean };
    const rules = [
        { when: (r: Result) => r.medical, target: 'medical' },
        { when: (r: Result) => r.manual, target: 'manual' },
        { when: (r: Result) => r.eligible, target: 'review' },
    ] as const;
    assert.equal(
        selectTransition({ medical: true, manual: true, eligible: true }, rules),
        'medical',
    );
    assert.equal(
        selectTransition({ medical: false, manual: true, eligible: true }, rules),
        'manual',
    );
    assert.equal(
        selectTransition({ medical: false, manual: false, eligible: true }, rules),
        'review',
    );
    assert.equal(
        selectTransition({ medical: false, manual: false, eligible: false }, rules),
        undefined,
    );
});
test('reactive presentation follows scope hierarchy, preserves static constraints and reverts', () => {
    const scope = { tenantId: 'child', productId: 'plan' },
        ancestry = ['root', 'child'];
    const base = Object.freeze({
        'Screen.field.value': Object.freeze({
            label: 'Static',
            required: true,
            readOnly: true,
            options: ['allowed'],
        }),
    });
    const spec: ConditionalPresentationSpec<{ active: boolean }> = {
        ids: ['field.value', 'action.optional'],
        optionalVisibility: ['action.optional'],
        rules: [
            {
                tenantId: 'child',
                productId: 'plan',
                when: (f) => f.active,
                components: { 'field.value': { label: 'Child product', disabled: false } },
            },
            {
                tenantId: 'root',
                when: (f) => f.active,
                components: { 'field.value': { label: 'Root' } },
            },
            {
                productId: 'plan',
                when: (f) => f.active,
                components: { 'field.value': { label: 'Product' } },
            },
            {
                when: (f) => f.active,
                components: {
                    'field.value': { label: 'Common' },
                    'action.optional': { visible: false },
                },
            },
            {
                tenantId: 'unrelated',
                when: () => {
                    throw Error('Unrelated rule ran');
                },
                components: { 'field.value': { label: 'Wrong' } },
            },
        ],
    };
    const active = resolveConditionalPresentation(
        base,
        'Screen',
        scope,
        ancestry,
        { active: true },
        spec,
    );
    assert.deepEqual(active['Screen.field.value'], {
        label: 'Child product',
        required: true,
        readOnly: true,
        options: ['allowed'],
        disabled: false,
    });
    const disabledBase = {
        ...base,
        'Screen.field.value': { ...base['Screen.field.value'], disabled: true },
    };
    const disabled = resolveConditionalPresentation(
        disabledBase,
        'Screen',
        scope,
        ancestry,
        { active: true },
        spec,
    );
    assert.equal(disabled['Screen.field.value']?.disabled, true);
    assert.equal(active['Screen.action.optional']?.visible, false);
    assert.deepEqual(
        resolveConditionalPresentation(base, 'Screen', scope, ancestry, { active: false }, spec),
        base,
    );
    assert.equal(base['Screen.field.value'].label, 'Static');
    assert.deepEqual(
        resolveConditionalPresentation(
            base,
            'Screen',
            { tenantId: 'root', productId: 'plan' },
            ['root'],
            { active: true },
            spec,
        )['Screen.field.value']?.label,
        'Root',
    );
});
test('dynamic rules reject unknown ids, hiding mandatory fields and changing business policy', () => {
    const scope = { tenantId: 'root', productId: 'plan' },
        base = { 'Screen.field.value': { required: true } };
    const evaluate = (components: Record<string, unknown>, dynamicFields: string[] = []) =>
        resolveConditionalPresentation(
            base,
            'Screen',
            scope,
            ['root'],
            {},
            {
                ids: ['field.value'],
                dynamicFields,
                rules: [{ when: () => true, components: components as never }],
            },
        );
    assert.throws(() => evaluate({ 'field.unknown': { label: 'X' } }), /Unknown dynamic/);
    assert.throws(() => evaluate({ 'field.value': { visible: false } }), /Visibility/);
    assert.throws(
        () => evaluate({ 'field.value': { required: false } }, ['field.value']),
        /Unsupported/,
    );
    assert.throws(
        () => evaluate({ 'field.value': { options: ['forbidden'] } }),
        /Dynamic field constraints not enabled/,
    );
    const hidden = resolveConditionalPresentation(
        { 'Screen.action.optional': { visible: false } },
        'Screen',
        scope,
        ['root'],
        {},
        {
            ids: ['action.optional'],
            optionalVisibility: ['action.optional'],
            rules: [{ when: () => true, components: { 'action.optional': { visible: true } } }],
        },
    );
    assert.equal(hidden['Screen.action.optional']?.visible, false);
});

test('main brand defaults and tenant overrides inherit without leaking across scopes', async () => {
    const { mainBrand, resolveTenantPolicy } = await import('#app/configuration/index.ts');
    const alpha = resolveTenantPolicy('alpha', 'life').brand;
    const parent = resolveTenantPolicy('delta', 'life').brand;
    const child = resolveTenantPolicy('delta-12', 'life').brand;
    assert.equal(alpha.primary, mainBrand.primary);
    assert.equal(child.primary, '#7c3aed');
    assert.equal(child.radius, parent.radius);
    assert.equal(child.background, mainBrand.background);
    assert.equal(child.fontFamily, mainBrand.fontFamily);
    assert.equal(child.buttonMinHeight, mainBrand.buttonMinHeight);
    assert.notEqual(child.primary, parent.primary);
    assert.equal(mainBrand.primary, alpha.primary);
});

test('combined screen resolution preserves independent fresh scoped results', async () => {
    const scope = { tenantId: 'delta-12', productId: 'life' } as const;
    const screen = await resolveScreenConfiguration(scope, 'A101');
    assert.deepEqual(screenPresentation(screen), {
        ...(await resolvePresentation('delta-12', 'life', 'A101')),
    });
    assert.notEqual(
        screenPresentation(screen),
        screenPresentation(await resolveScreenConfiguration(scope, 'A101')),
    );
    assert.deepEqual(screen.template, await resolveScreenTemplate('delta-12', 'life', 'A101'));
    assert.equal(screen.template.templateId, 'registration-tabbed');
    const snapshot = await resolveApplicationConfiguration(scope);
    assert.deepEqual(snapshot.templates.A101, screen.template);
    assert.ok(Object.isFrozen(screenPresentation(screen)));
    assert.ok(Object.keys(screenPresentation(screen)).every((key) => key.startsWith('A101.')));
    await assert.rejects(
        () => resolveScreenConfiguration({ ...scope, tenantId: 'unknown' }, 'A101'),
        /Unknown/,
    );
});

import { indexScopedLayers } from '#framework/configuration/keys.ts';
test('static index hides mutation and owns immutable copies of authored layers', () => {
    const original = { tenantId: 'child', nested: { options: ['one'] } };
    const scoped = { tenantId: 'child', productId: 'life', nested: { options: ['specific'] } };
    const index = indexScopedLayers([original, scoped]);
    const layer = index.get(configurationKey('child', undefined));
    assert.ok(layer);
    assert.ok(Object.isFrozen(index));
    assert.ok(Object.isFrozen(layer));
    assert.ok(Object.isFrozen(layer.nested));
    assert.ok(Object.isFrozen(layer.nested.options));
    assert.equal('set' in index, false);
    original.nested.options.push('two');
    assert.deepEqual(layer.nested.options, ['one']);
    assert.deepEqual(index.get(configurationKey('child', 'life'))?.nested.options, ['specific']);
    assert.equal(index.get(configurationKey('child', 'health')), undefined);
    assert.equal(index.get(configurationKey('child')), undefined);
    assert.throws(() => layer.nested.options.push('three'), TypeError);
});

test('browser context projection drops server metadata and owns permissions', () => {
    const server: AppContext & { requestId: string; internalSecret: string } = {
        tenantId: 'alpha',
        productId: 'life',
        userId: 'alice',
        locale: 'en',
        permissions: ['customer:read'],
        requestId: 'request-1',
        internalSecret: 'test-only',
    };
    const browser = toBrowserContext(server);
    assert.deepEqual(browser, {
        tenantId: 'alpha',
        productId: 'life',
        userId: 'alice',
        locale: 'en',
        permissions: ['customer:read'],
    });
    browser.permissions.push('application:create');
    assert.deepEqual(server.permissions, ['customer:read']);
});

test('concurrent application entry preserves policy, screen, and scope isolation', async () => {
    const scopes = [
        { tenantId: 'alpha', productId: 'life' },
        { tenantId: 'delta-12', productId: 'life' },
        { tenantId: 'delta-20', productId: 'health' },
        { tenantId: 'alpha', productId: 'life' },
    ] as const;
    const entries = await Promise.all(scopes.map((scope) => resolveApplicationEntry(scope)));
    for (const [index, scope] of scopes.entries()) {
        const entry = entries[index]!;
        assert.deepEqual(entry.scope, scope);
        assert.deepEqual(entry.ancestry, tenantPath(scope.tenantId));
        assert.deepEqual(entry.policy, resolveTenantPolicy(scope.tenantId, scope.productId));
        assert.deepEqual(entry.screen, await resolveApplicationScreen(scope, 'A101'));
        assert.ok(Object.isFrozen(entry));
    }
    assert.deepEqual(entries[0], entries[3]);
    assert.notEqual(entries[0], entries[3]);
    assert.notEqual(entries[0]!.screen, entries[3]!.screen);
});

test('process entry and transitions resolve only one screen and preserve scoped parity', async () => {
    const scope = { tenantId: 'delta-12', productId: 'life' } as const;
    const entry = await resolveApplicationEntry(scope);
    const full = await resolveApplicationConfiguration(scope);
    assert.deepEqual(Object.keys(entry).sort(), [
        'ancestry',
        'policy',
        'processDefinition',
        'scope',
        'screen',
    ]);
    assert.equal(entry.screen.screenId, 'A101');
    assert.deepEqual(entry.screen, await resolveApplicationScreen(scope, 'A101'));
    assert.deepEqual(
        [...entry.screen.commonComponents, ...entry.screen.dynamicComponents],
        full.composition.A101,
    );
    assert.deepEqual(entry.screen.template, full.templates.A101);
    for (const screenId of ['A101', 'A102', 'A103'] as const) {
        const screen = await resolveApplicationScreen(scope, screenId);
        assert.deepEqual(Object.keys(screen).sort(), [
            'commonComponents',
            'dynamicComponents',
            'next',
            'rules',
            'screenActions',
            'screenId',
            'sharedComponents',
            'template',
        ]);
        assert.ok(
            Object.keys(screenPresentation(screen)).every((id) => id.startsWith(screenId + '.')),
        );
        assert.equal(Object.getPrototypeOf(screenPresentation(screen)), Object.prototype);
        assert.deepEqual(screen.template, full.templates[screenId]);
        assert.deepEqual(
            screenPresentation(screen),
            Object.fromEntries(
                Object.entries(full.components).filter(([id]) => id.startsWith(screenId + '.')),
            ),
        );
    }
    assert.deepEqual((await resolveApplicationScreen(scope, 'A103')).dynamicComponents, []);
});

test('policy layouts are scoped and contain no runtime values', async () => {
    const lifeScope = { tenantId: 'alpha', productId: 'life' } as const;
    const healthScope = { tenantId: 'alpha', productId: 'health' } as const;
    for (const screenId of ['A101', 'A102'] as const) {
        const life = await resolveApplicationScreen(lifeScope, screenId);
        const health = await resolveApplicationScreen(healthScope, screenId);
        const names = life.dynamicComponents
            .find((slot) => slot.id === 'coverage')
            ?.summaryFields?.map(({ name }) => name);
        assert.deepEqual(names, [
            'insuredAmount',
            'premiumAmount',
            'exchangeRate',
            'crossRate',
            'accumulationRate',
        ]);
        assert.equal(
            health.dynamicComponents.find((slot) => slot.id === 'coverage')?.summaryFields,
            undefined,
        );
        assert.ok(
            life.dynamicComponents
                .find((slot) => slot.id === 'coverage')
                ?.summaryFields?.every((field) => !Object.hasOwn(field, 'value')),
        );
    }
});

test('backend guard wins over scoped presentation and reverts when facts change', () => {
    const scope = { tenantId: 'child', productId: 'plan' };
    const spec: ConditionalPresentationSpec<{ allowed: boolean; selected: boolean }> = {
        ids: ['action.optional'],
        optionalVisibility: ['action.optional'],
        rules: [
            {
                tenantId: 'child',
                when: (facts) => facts.selected,
                components: { 'action.optional': { visible: true, disabled: false } },
            },
        ],
        guards: [
            {
                when: (facts) => !facts.allowed || !facts.selected,
                components: { 'action.optional': { visible: false, disabled: true } },
            },
        ],
    };
    const resolve = (allowed: boolean, selected: boolean) =>
        resolveConditionalPresentation(
            {},
            'Screen',
            scope,
            ['root', 'child'],
            { allowed, selected },
            spec,
        )['Screen.action.optional'];
    assert.deepEqual(resolve(false, true), { visible: false, disabled: true });
    assert.deepEqual(resolve(true, true), { visible: true, disabled: false });
    assert.deepEqual(resolve(true, false), { visible: false, disabled: true });
});

test('indexed resolvers preserve scope order and standalone duplicate validation', () => {
    const scope = { tenantId: 'child', productId: 'plan' };
    const ancestry = ['parent', 'child'];
    const layers = [
        { tenantId: 'child', components: { 'A101.field.name': { label: 'Child' } } },
        {
            tenantId: 'parent',
            components: { 'A101.field.name': { required: true, label: 'Parent' } },
        },
        { components: { 'A101.field.name': { label: 'Base' } } },
        { tenantId: 'other', components: { 'A101.field.name': { label: 'Other' } } },
    ];
    const result = resolveComponentConfiguration(indexScopedLayers(layers), scope, ancestry);
    assert.deepEqual(result, resolveComponentConfiguration(layers, scope, ancestry));
    assert.deepEqual(result['A101.field.name'], { label: 'Child', required: true });
    assert.throws(
        () => resolveComponentConfiguration([...layers, layers[0]!], scope, ancestry),
        /Duplicate/,
    );
    const templates = [
        { tenantId: 'child', screens: { A101: { density: 'compact' as const } } },
        { screens: { A101: { templateId: 'base' } } },
    ];
    const args = [scope, ancestry, 'A101', 'base', ['base']] as const;
    assert.deepEqual(
        resolveTemplateConfiguration(indexScopedLayers(templates), ...args),
        resolveTemplateConfiguration(templates, ...args),
    );
    assert.throws(
        () => resolveTemplateConfiguration([...templates, templates[0]!], ...args),
        /Duplicate/,
    );
});

import {
    selectScopedTransition,
    startScreenHistory,
    visitScreen,
    backScreen,
    validateCommittedDestination,
} from '#framework/screen-engine/workflow-transition.ts';

test('scoped UI transition rules choose the most specific matching route and preserve entry history', () => {
    const scope = { tenantId: 'child', productId: 'plan' };
    const rules = [
        { target: 'review' },
        { productId: 'plan', when: (f: { extra: boolean }) => f.extra, target: 'details' },
        {
            tenantId: 'child',
            productId: 'plan',
            when: (f: { extra: boolean }) => f.extra,
            target: 'extra',
        },
        { tenantId: 'unrelated', target: 'wrong' },
    ];
    assert.equal(selectScopedTransition({ extra: true }, scope, ['root', 'child'], rules), 'extra');
    assert.equal(
        selectScopedTransition({ extra: false }, scope, ['root', 'child'], rules),
        'review',
    );
    const initial = { name: 'Original' };
    let history = startScreenHistory<string, { name: string }>('entry', initial);
    initial.name = 'Changed externally';
    history = visitScreen(history, 'extra', { name: 'Extra' });
    history = visitScreen(history, 'extra', { name: 'Second instance' });
    assert.equal(history.entries.at(-1)?.entryKey, 2);
    history = backScreen(history);
    assert.equal(history.entries.at(-1)?.input.name, 'Extra');
    assert.equal(history.entries.at(-1)?.entryKey, 3);
    history = backScreen(history);
    assert.equal(history.entries.at(-1)?.input.name, 'Original');
});

test('dynamic field constraints tighten static validation and revert with facts', () => {
    const base = {
        'Example.field.choice': { options: ['a', 'b'], required: false },
        'Example.field.amount': { min: 10, max: 100 },
    };
    const scope = { tenantId: 'child', productId: 'plan' };
    const spec = {
        ids: ['field.choice', 'field.amount'],
        dynamicFields: ['field.choice', 'field.amount'],
        rules: [
            {
                when: (f: { active: boolean }) => f.active,
                components: {
                    'field.choice': { required: true, options: ['b', 'c'] },
                    'field.amount': { min: 20, max: 200 },
                },
            },
        ],
    } satisfies ConditionalPresentationSpec<{ active: boolean }>;
    const resolve = (active: boolean) =>
        resolveConditionalPresentation(base, 'Example', scope, ['child'], { active }, spec);
    const config = resolve(true);
    assert.deepEqual(config['Example.field.choice'], { options: ['b'], required: true });
    assert.deepEqual(config['Example.field.amount'], { min: 20, max: 100 });
    assert.equal(configuredFieldIssues({ choice: 'a', amount: '15' }, config, 'Example').length, 2);
    assert.equal(configuredFieldIssues({ choice: 'b', amount: '20' }, config, 'Example').length, 0);
    assert.deepEqual(resolve(false), base);
    assert.throws(
        () =>
            resolveConditionalPresentation(
                base,
                'Example',
                scope,
                ['child'],
                { active: true },
                { ...spec, dynamicFields: [] },
            ),
        /not enabled/,
    );
});

test('committed branching accepts only an allowed destination and exact acknowledgement', () => {
    const acknowledgement = { workflowId: 'example', version: 3, screenId: 'extra' };
    const expected = { workflowId: 'example', version: 2, targets: ['review', 'extra'] };
    validateCommittedDestination(acknowledgement, expected);
    assert.throws(
        () => validateCommittedDestination(acknowledgement, { ...expected, targets: ['review'] }),
        /Invalid workflow acknowledgement/,
    );
    assert.throws(
        () => validateCommittedDestination(acknowledgement, { ...expected, version: 1 }),
        /Invalid workflow acknowledgement/,
    );
    assert.throws(
        () => validateCommittedDestination(acknowledgement, { ...expected, requireReceipt: true }),
        /Invalid workflow acknowledgement/,
    );
});

test('dynamic read-only policies tighten configured fields and revert to static presentation', () => {
    const base = { 'Example.field.code': { readOnly: false } };
    const scope = { tenantId: 'child', productId: 'plan' };
    const spec = {
        ids: ['field.code'],
        dynamicFields: ['field.code'],
        rules: [
            {
                when: (facts: { locked: boolean }) => facts.locked,
                components: { 'field.code': { readOnly: true } },
            },
        ],
    } satisfies ConditionalPresentationSpec<{ locked: boolean }>;
    assert.equal(
        resolveConditionalPresentation(base, 'Example', scope, ['child'], { locked: true }, spec)[
            'Example.field.code'
        ]?.readOnly,
        true,
    );
    assert.deepEqual(
        resolveConditionalPresentation(base, 'Example', scope, ['child'], { locked: false }, spec),
        base,
    );
});

test('dynamic presentation does not convert static read-only into disabled', () => {
    const base = { 'Example.field.code': { readOnly: true } };
    const scope = { tenantId: 'child', productId: 'plan' };
    const spec = {
        ids: ['field.code'],
        rules: [{ when: () => true, components: { 'field.code': { label: 'Code' } } }],
    };
    const config = resolveConditionalPresentation(base, 'Example', scope, ['child'], {}, spec);
    assert.deepEqual(config['Example.field.code'], { readOnly: true, label: 'Code' });
});

test('shared Life field identities match the product defaults', () => {
    assert.deepEqual(Object.keys(lifeDesignDefaults), [...lifeDesignFields]);
});

test('screen rule loading selects the requested product and tenant group only', async () => {
    const alpha = await loadScreenRules('A101', { tenantId: 'alpha', productId: 'life' }, [
        'alpha',
    ]);
    assert.deepEqual(
        alpha.map(({ when }) => when),
        [{ productId: 'life' }],
    );
    const scope = { tenantId: 'delta-20', productId: 'health' };
    const delta = await loadScreenRules('A101', scope, ['delta', 'delta-20']);
    assert.ok(delta.some(({ when }) => when.productId === 'health'));
    assert.ok(delta.some(({ when }) => when.tenantGroup === 'delta'));
    assert.ok(delta.every(({ when }) => when.productId !== 'life'));
    const child = await loadScreenRules(
        'A101',
        {
            tenantId: 'delta-12',
            productId: 'life',
        },
        ['delta', 'delta-12'],
    );
    assert.ok(child.some(({ when }) => when.productId === 'life' && when.tenantId === 'delta-12'));
    const sibling = await loadScreenRules(
        'A101',
        {
            tenantId: 'delta-13',
            productId: 'life',
        },
        ['delta', 'delta-13'],
    );
    assert.ok(
        sibling.some(({ when }) => when.productId === 'life' && when.tenantGroup === 'delta'),
    );
    assert.ok(sibling.every(({ when }) => when.tenantId !== 'delta-12'));
});

test('presentation conditions handle missing values and unsafe paths', () => {
    const facts = { form: { currency: 'USD', count: 0, confirmed: false } };
    const condition = {
        all: [
            { path: 'form.currency', operator: 'notEmpty' },
            { path: 'form.currency', operator: 'notEquals', value: 'JPY' },
        ],
    } as const;
    assert.equal(evaluatePresentationCondition(condition, facts), true);
    const count = { path: 'form.count', operator: 'notEmpty' } as const;
    const confirmed = { path: 'form.confirmed', operator: 'notEmpty' } as const;
    assert.equal(evaluatePresentationCondition(count, facts), true);
    assert.equal(evaluatePresentationCondition(confirmed, facts), true);
    const missing = { path: 'form.missing', operator: 'notEquals', value: 'JPY' } as const;
    assert.equal(evaluatePresentationCondition(missing, facts), false);
    const unsafe = { path: 'constructor.name', operator: 'exists' } as const;
    const run = () => evaluatePresentationCondition(unsafe, facts);
    assert.throws(run, /Invalid presentation fact path/);
});

test('Life presentation is serializable and isolated from Health', async () => {
    const scope = { tenantId: 'alpha', productId: 'life' } as const;
    const life = await resolveApplicationScreen(scope, 'A101');
    const health = await resolveApplicationScreen({ ...scope, productId: 'health' }, 'A101');
    const presentation = life.rules.presentation;
    assert.ok(presentation);
    assert.deepEqual(JSON.parse(JSON.stringify(presentation)), presentation);
    assert.equal(health.rules.presentation, undefined);
    function resolve(currency: string, calculationStatus = 'idle') {
        const facts = {
            form: { currency, course: '', premiumMethod: '' },
            backend: { calculationStatus },
        };
        const config = resolveConditionalPresentation(
            screenPresentation(life),
            'A101',
            scope,
            ['alpha'],
            facts,
            presentation!,
        );
        return config;
    }
    const usd = resolve('USD');
    const jpy = resolve('JPY');
    const aud = resolve('AUD');
    assert.equal(usd['A101.field.lifeDesign.exchangeRate']?.required, true);
    assert.equal(jpy['A101.field.lifeDesign.exchangeRate']?.disabled, true);
    assert.equal(jpy['A101.field.lifeDesign.exchangeRate']?.required, undefined);
    assert.equal(aud['A101.field.lifeDesign.crossRate']?.visible, undefined);
    const action = 'A101.action.calculatePremium';
    assert.equal(resolve('JPY', 'ready')[action]?.label, 'Recalculate premium');
    assert.equal(resolve('JPY', 'loading')[action]?.disabled, true);
    assert.equal(resolve('JPY', 'idle')[action]?.label, undefined);
    assert.equal(resolve('JPY', 'error')[action]?.label, undefined);
});

test('component trees reject duplicate identities and invalid field paths', () => {
    const field = configuredField('name', { label: 'Name' });
    assert.deepEqual(componentTreeIds([field]), ['field.name']);
    assert.throws(() => componentTreeIds([field, field]), /duplicate component ID/);
    const invalid = { ...field, name: 'other' };
    assert.throws(() => componentTreeIds([invalid]), /Invalid configured field path/);
});

test('conditional rule buckets preserve scope precedence and authored order', () => {
    const calls: string[] = [];
    function rule(label: string, tenantId?: string, productId?: string) {
        return {
            tenantId,
            productId,
            when: () => {
                calls.push(label);
                return true;
            },
            components: { 'field.name': { label } },
        };
    }
    const spec: ConditionalPresentationSpec<object> = {
        ids: ['field.name'],
        rules: [
            rule('child-product', 'child', 'life'),
            rule('product-first', undefined, 'life'),
            rule('other-tenant', 'other'),
            rule('root-product', 'root', 'life'),
            rule('common'),
            rule('child', 'child'),
            rule('root', 'root'),
            rule('product-last', undefined, 'life'),
            rule('other-product', undefined, 'health'),
        ],
    };
    const result = resolveConditionalPresentation(
        {},
        'Screen',
        { tenantId: 'child', productId: 'life' },
        ['root', 'child'],
        {},
        spec,
    );
    assert.deepEqual(calls, [
        'common',
        'product-first',
        'product-last',
        'root',
        'root-product',
        'child',
        'child-product',
    ]);
    assert.equal(result['Screen.field.name']?.label, 'child-product');
});

test('shared policy definitions and tenant labels are explicitly reused across screens without leakage', async () => {
    for (const tenantId of ['alpha', 'delta-12', 'delta-13']) {
        const life = { tenantId, productId: 'life' } as const;
        const health = { tenantId, productId: 'health' } as const;
        for (const screen of ['A101', 'A102'] as const) {
            assert.deepEqual(
                (await resolveApplicationScreen(life, screen)).dynamicComponents.find(
                    (slot) => slot.id === 'coverage',
                )?.summaryFields,
                policySummaryFields,
            );
            assert.equal(
                (await resolveApplicationScreen(health, screen)).dynamicComponents.find(
                    (slot) => slot.id === 'coverage',
                )?.summaryFields,
                undefined,
            );
        }
        const registration = await resolveApplicationScreen(life, 'A101');
        const confirmation = await resolveApplicationScreen(life, 'A102');
        const expected = tenantId.startsWith('delta') ? 'Advisor code' : undefined;
        assert.equal(screenPresentation(registration)['A101.field.agentCode']?.label, expected);
        assert.equal(screenPresentation(confirmation)['A102.row.agentCode']?.label, expected);
        assert.equal(screenPresentation(registration)['A102.row.agentCode'], undefined);
        assert.equal(screenPresentation(confirmation)['A101.field.agentCode'], undefined);
    }
});

test('prepared rule modules reuse immutable authored fragments across concurrent scopes', async () => {
    const alpha = { tenantId: 'alpha', productId: 'life' } as const;
    const child = { tenantId: 'delta-12', productId: 'life' } as const;
    const health = { tenantId: 'delta-20', productId: 'health' } as const;
    const [first, second, scoped] = await Promise.all([
        loadScreenRules('A101', alpha, tenantPath(alpha.tenantId)),
        loadScreenRules('A101', alpha, tenantPath(alpha.tenantId)),
        loadScreenRules('A101', child, tenantPath(child.tenantId)),
    ]);
    assert.notEqual(first, second);
    // Authored fragments are prepared once by their lazy module and shared by reference.
    assert.equal(first[0]!.apply, second[0]!.apply);
    assert.equal(first[0]!.apply, scoped[0]!.apply);
    assert.equal(first[0]!.components, scoped[0]!.components);
    const rule = first[0]!;
    assert.ok(Object.isFrozen(rule));
    assert.ok(Object.isFrozen(rule.apply));
    assert.ok(Object.isFrozen(rule.components));
    const form = rule.apply.formComponents!;
    assert.ok(Object.isFrozen(form));
    assert.ok(form.every(Object.isFrozen));
    assert.throws(() => Object.assign(rule.apply, { template: {} }), TypeError);

    const expected = await Promise.all(
        [alpha, child, health].map((scope) => resolveApplicationScreen(scope, 'A101')),
    );
    const calls = Array.from({ length: 100 }, (_, i) => [alpha, child, health][i % 3]!);
    const results = await Promise.all(
        calls.map((scope) => resolveApplicationScreen(scope, 'A101')),
    );
    for (const [i, screen] of results.entries()) {
        assert.deepEqual(screen, expected[i % 3]);
        assert.notEqual(screen, expected[i % 3]);
        assert.ok(Object.isFrozen(screenPresentation(screen)));
    }
    // Unchanged presentation values and base composition share immutable references.
    const [a, b] = [results[0]!, results[3]!];
    const [field] = Object.keys(screenPresentation(a));
    assert.ok(field);
    assert.equal(screenPresentation(a)[field!], screenPresentation(b)[field!]);
    assert.ok(Object.isFrozen(screenPresentation(a)[field!]));
    assert.equal(a.commonComponents[0]!.children, b.commonComponents[0]!.children);
    assert.notEqual(screenPresentation(a), screenPresentation(b));
    assert.notEqual(a.dynamicComponents, results[2]!.dynamicComponents);
    assert.equal(results[2]!.dynamicComponents.at(-1)?.renderer, 'coverage.health.delta20');
});

test('file-name scopes parse strictly and order least specific first', async () => {
    const { createScopeVocabulary, parseScopeName, scopeNameChain } =
        await import('#app/configuration/scope-names.ts');
    const vocabulary = createScopeVocabulary({
        tenants: { parent: {}, child: { parentId: 'parent' }, other: {} },
        products: ['life', 'term'],
        tenantGroups: { partners: ['other'] },
        productGroups: { protection: ['life', 'term'] },
    });
    assert.deepEqual(parseScopeName('life', vocabulary), { productId: 'life' });
    assert.deepEqual(parseScopeName('parent', vocabulary), { tenantGroup: 'parent' });
    assert.deepEqual(parseScopeName('child.life', vocabulary), {
        tenantId: 'child',
        productId: 'life',
    });
    assert.deepEqual(parseScopeName('partners.protection', vocabulary), {
        tenantGroup: 'partners',
        productGroup: 'protection',
    });
    for (const name of ['unknown', 'life.parent', 'parent.child', 'a.b.c'])
        assert.throws(() => parseScopeName(name, vocabulary), /Unknown scope/);
    assert.deepEqual(
        scopeNameChain({ tenantId: 'child', productId: 'life' }, ['parent', 'child'], vocabulary),
        [
            'protection',
            'life',
            'parent',
            'parent.protection',
            'parent.life',
            'child',
            'child.protection',
            'child.life',
        ],
    );
    assert.throws(
        () =>
            createScopeVocabulary({
                tenants: { life: {} },
                products: ['life'],
                tenantGroups: {},
                productGroups: {},
            }),
        /distinct/,
    );
    const { defineScreenOverride } = await import('#app/screens/catalogue/contracts.ts');
    const override = defineScreenOverride('Example', {
        components: { 'field.name': { label: 'N' } },
    });
    assert.deepEqual(override.components, { 'Example.field.name': { label: 'N' } });
    assert.ok(Object.isFrozen(override.apply));
});

test('a shared section variant applies to every screen that shows the section', async () => {
    const scope = { tenantId: 'delta-03', productId: 'health' } as const;
    const [registration, confirmation] = await Promise.all([
        resolveApplicationScreen(scope, 'A101'),
        resolveApplicationScreen(scope, 'A102'),
    ]);
    const input = screenPresentation(registration)['A101.field.agentCode'];
    const review = screenPresentation(confirmation)['A102.row.agentCode'];
    assert.equal(input?.label, 'Advisor code');
    assert.equal(review?.label, 'Advisor code');
    const alpha = await resolveApplicationScreen({ tenantId: 'alpha', productId: 'life' }, 'A101');
    assert.equal(screenPresentation(alpha)['A101.field.agentCode'], undefined);
});

test('shared application components are separate from sections and support scoped replacement', async () => {
    const scope = { tenantId: 'alpha', productId: 'life' } as const;
    for (const id of ['A101', 'A102', 'A103'] as const) {
        const screen = await resolveApplicationScreen(scope, id);
        assert.deepEqual(screen.sharedComponents, [
            { id: 'shared.progress', renderer: 'workflow.progress' },
        ]);
        assert.ok(
            ![...screen.commonComponents, ...screen.dynamicComponents].some(
                ({ id }) => id === 'shared.progress',
            ),
        );
        assert.ok(Object.isFrozen(screen.sharedComponents));
    }
    assert.deepEqual((await resolvePageConfiguration(scope, 'A104')).sharedComponents, []);
    const { resolveSharedComponents } = await import('#app/configuration/catalogue/composition.ts');
    assert.deepEqual(
        resolveSharedComponents('A101', [
            { kind: 'replace', id: 'shared.progress', renderer: 'workflow.progress.compact' },
        ]),
        [{ id: 'shared.progress', renderer: 'workflow.progress.compact' }],
    );
    assert.deepEqual(
        resolveSharedComponents('A103', [{ kind: 'remove', id: 'shared.progress' }]),
        [],
    );
    assert.throws(
        () =>
            resolveSharedComponents('A102', [
                { kind: 'replace', id: 'shared.progress', renderer: 'unregistered' },
            ]),
        /Incompatible/,
    );
});

test('progress follows committed business stage including resume, back and receipt details', () => {
    const model = { name: 'example' };
    const status = (state: ReturnType<typeof startApplication<typeof model>>) =>
        applicationProgress(state).map(({ status }) => status);
    const initial = startApplication<typeof model>();
    assert.deepEqual(status(initial), ['current', 'pending', 'pending']);
    const review = restoreApplication({ screenId: 'A102', model });
    assert.deepEqual(status(review), ['completed', 'current', 'pending']);
    assert.deepEqual(status(applicationTransition(review, { type: 'BACK' })), status(initial));
    const completion = restoreApplication({ screenId: 'A103', model, receiptId: 'receipt' });
    const details = restoreApplication({ screenId: 'A102', model, receiptId: 'receipt' });
    assert.deepEqual(status(completion), ['completed', 'completed', 'current']);
    assert.deepEqual(status(details), status(completion));
});

test('component events enforce renderer capabilities, local action ids and scoped precedence', () => {
    const nodes = [
        configuredField('code', {
            label: 'Code',
            button: { id: 'action.lookup', label: 'Lookup' },
        }),
        configuredField('option', { label: 'Option', options: [['x', 'X']] }),
    ];
    const bindings = [
        { componentId: 'field.code', event: 'onBlur', action: 'LOOKUP' },
        { componentId: 'field.option', event: 'onSelect', action: 'SELECT' },
        { componentId: 'action.lookup', event: 'onClick', action: 'LOOKUP' },
        { componentId: 'section.details', event: 'onExpand', action: 'OPEN' },
    ] as const satisfies readonly ComponentEventBinding[];
    const allowed = ['LOOKUP', 'SELECT', 'OPEN', 'SCOPED_LOOKUP'];
    assert.doesNotThrow(() =>
        validateComponentEvents(nodes, bindings, allowed, ['section.details']),
    );
    assert.throws(() => componentTreeIds(nodes), /Button requires registered action/);
    const scoped = mergeComponentEvents([
        bindings,
        [{ componentId: 'field.code', event: 'onBlur', action: 'SCOPED_LOOKUP' }],
    ]);
    assert.equal(componentEventAction(scoped, 'field.code', 'onBlur'), 'SCOPED_LOOKUP');
    assert.equal(componentEventAction(bindings, 'field.code', 'onBlur'), 'LOOKUP');
    assert.ok(Object.isFrozen(scoped));
    assert.throws(
        () => mergeComponentEvents([[bindings[0], bindings[0]]]),
        /Duplicate component event/,
    );
    for (const binding of [
        { componentId: 'field.missing', event: 'onBlur', action: 'LOOKUP' },
        { componentId: 'field.code', event: 'onSelect', action: 'LOOKUP' },
        { componentId: 'field.code', event: 'onClick', action: 'LOOKUP' },
        { componentId: 'action.lookup', event: 'onChange', action: 'LOOKUP' },
        { componentId: 'section.details', event: 'onBlur', action: 'LOOKUP' },
    ] as const)
        assert.throws(
            () =>
                validateComponentEvents(nodes, [...bindings, binding], allowed, [
                    'section.details',
                ]),
            /Unsupported component event/,
        );
    assert.throws(
        () =>
            validateComponentEvents(
                nodes,
                [...bindings, { componentId: 'field.code', event: 'onFocus', action: 'UNKNOWN' }],
                allowed,
                ['section.details'],
            ),
        /Unregistered component event action/,
    );
    assert.throws(
        () =>
            validateComponentEvents(nodes, [...bindings, bindings[0]], allowed, [
                'section.details',
            ]),
        /Duplicate component event/,
    );
    assert.throws(
        () =>
            validateComponentEvents(
                nodes,
                [{ componentId: 'action.lookup', event: 'onClick', action: 'UNKNOWN' }],
                allowed,
            ),
        /Unregistered component event action/,
    );
    const unavailable = configuredField('code', {
        label: 'Code',
        button: { id: 'action.lookup', label: 'Lookup', disabled: true },
    });
    assert.doesNotThrow(() => validateComponentEvents([unavailable], [], []));
});

test('product event bindings resolve only for the selected active screen and scope', async () => {
    for (const tenantId of ['alpha', 'delta-12'] as const) {
        const life = await resolveApplicationScreen({ tenantId, productId: 'life' }, 'A101');
        assert.deepEqual(life.rules.events, [
            {
                componentId: 'action.useContractorName',
                event: 'onClick',
                action: 'USE_CONTRACTOR_NAME',
            },
            { componentId: 'action.resetDesign', event: 'onClick', action: 'RESET_DESIGN' },
            {
                componentId: 'action.calculatePremium',
                event: 'onClick',
                action: 'CALCULATE_PREMIUM',
            },
        ]);
        const health = await resolveApplicationScreen({ tenantId, productId: 'health' }, 'A101');
        assert.deepEqual(health.rules.events, [
            {
                componentId: 'action.useContractorName',
                event: 'onClick',
                action: 'USE_CONTRACTOR_NAME',
            },
        ]);
        assert.deepEqual(
            (await resolveApplicationScreen({ tenantId, productId: 'life' }, 'A102')).rules.events,
            [],
        );
    }
});

test('common section descriptors and product components stay independent of tenant exceptions', async () => {
    const { registrationCommonComponents } =
        await import('#app/screens/application/A101-information-registration/components/common.ts');
    const { confirmationCommonComponents } =
        await import('#app/screens/application/A102-confirmation/components/common.ts');
    const { resolveRegistrationEvents } =
        await import('#app/screens/application/A101-information-registration/actions.ts');
    const { lifeFormComponents } =
        await import('#app/screens/application/A101-information-registration/components/life.ts');
    const common = Object.values(registrationCommonComponents);
    const confirmation = Object.values(confirmationCommonComponents);
    assert.deepEqual(
        common.map(({ id }) => id),
        confirmation.map(({ id }) => id),
    );
    assert.ok(common.every(({ children }) => Object.isFrozen(children)));
    assert.ok(confirmation.every(({ children }) => Object.isFrozen(children)));
    for (const tenantId of TENANTS) {
        for (const productId of PRODUCTS) {
            const scope = { tenantId, productId };
            const registration = await resolveScreenConfiguration(scope, 'A101');
            const review = await resolveScreenConfiguration(scope, 'A102');
            for (const { id, renderer } of common) {
                assert.ok(
                    registration.commonComponents.some(
                        (section) => section.id === id && section.renderer === renderer,
                    ),
                );
                assert.ok(
                    review.commonComponents.some(
                        (section) => section.id === id && section.renderer === renderer,
                    ),
                );
            }
            assert.deepEqual(
                JSON.parse(
                    JSON.stringify(
                        registration.dynamicComponents.find(
                            (slot) => slot.id === 'section.productFields',
                        )?.children ?? [],
                        (key, value) => (key === 'presentation' ? undefined : value),
                    ),
                ),
                productId === 'life' ? lifeFormComponents : [],
            );
            const events = resolveRegistrationEvents(
                common,
                registration.dynamicComponents.find((slot) => slot.id === 'section.productFields')
                    ?.children ?? [],
                registration.rules.events,
            );
            assert.deepEqual(
                events.map(({ action }) => action),
                productId === 'life'
                    ? ['USE_CONTRACTOR_NAME', 'RESET_DESIGN', 'CALCULATE_PREMIUM']
                    : ['USE_CONTRACTOR_NAME'],
            );
        }
    }
});

test('all registered screens return one serializable scoped descriptor contract', async () => {
    for (const tenantId of TENANTS)
        for (const productId of PRODUCTS)
            for (const screenId of ['A101', 'A102', 'A103', 'A104', 'A105'] as const) {
                const screen = await resolveScreenConfiguration({ tenantId, productId }, screenId);
                assert.equal(screen.screenId, screenId);
                assert.equal('components' in screen, false);
                assert.deepEqual(screenPresentation(screen), {
                    ...(await resolvePresentation(tenantId, productId, screenId)),
                });
                assert.deepEqual(
                    screenPresentation(JSON.parse(JSON.stringify(screen))),
                    screenPresentation(screen),
                );
                assert.ok(screen.screenActions.START.handler);
                assert.ok(Array.isArray(screen.rules.events));
                assert.ok(
                    Object.isFrozen(screen.commonComponents) &&
                        Object.isFrozen(screen.dynamicComponents),
                );
                assert.deepEqual(JSON.parse(JSON.stringify(screen)), screen);
            }
});

test('registration composition rejects unknown panel renderers and missing coverage before delivery', async () => {
    const { resolveScreenComposition } =
        await import('#app/configuration/catalogue/composition.ts');
    assert.throws(
        () =>
            resolveScreenComposition('life', 'A101', [
                { kind: 'replace', id: 'section.contractor', renderer: 'unknown' },
            ]),
        /renderer/i,
    );
    assert.throws(
        () => resolveScreenComposition('life', 'A101', [{ kind: 'remove', id: 'coverage' }]),
        /required/i,
    );
});

test('resolved properties live with their actual component owners', async () => {
    const scope = { tenantId: 'delta-12', productId: 'life' } as const;
    const registration = await resolveScreenConfiguration(scope, 'A101');
    const agent = registration.commonComponents.find(({ id }) => id === 'section.agent');
    assert.equal(agent?.children[0]?.presentation?.label, 'Advisor code');
    const design = registration.dynamicComponents.find(({ id }) => id === 'section.productFields');
    const group = design?.children.find(({ id }) => id === 'section.productDesign');
    assert.equal(group?.presentation?.label, 'Policy Design');
    assert.ok(group?.type === 'group');
    const currency = group.children.find(({ id }) => id === 'field.lifeDesign.currency');
    assert.deepEqual(currency?.presentation, {
        label: 'Contract currency',
        component: 'radio',
        defaultValue: 'AUD',
        options: ['USD', 'AUD', 'JPY'],
    });
    assert.ok(currency?.type === 'field');
    assert.deepEqual(currency.options, [
        ['USD', 'US dollar (USD)'],
        ['AUD', 'Australian dollar (AUD)'],
        ['JPY', 'Japanese yen (JPY)'],
    ]);
    const review = await resolveScreenConfiguration(scope, 'A102');
    assert.equal(
        review.commonComponents
            .find(({ id }) => id === 'section.agent')
            ?.elements?.find(({ id }) => id === 'row.agentCode')?.presentation.label,
        'Advisor code',
    );
    assert.equal(
        review.dynamicComponents
            .find(({ id }) => id === 'section.productDesign')
            ?.elements?.find(({ id }) => id === 'row.lifeDesign.currency')?.presentation.label,
        'Contract currency',
    );
    const search = await resolveScreenConfiguration(scope, 'A105');
    assert.equal(
        search.commonComponents.find(({ id }) => id === 'field.filter')?.presentation?.label,
        'Search policyholders',
    );
    assert.equal('components' in registration, false);
    assert.equal('components' in review, false);
    assert.equal('components' in search, false);
});

test('derived presentation includes chrome, shared, component button, summary and action targets', async () => {
    const base = await resolveScreenConfiguration(
        { tenantId: 'alpha', productId: 'health' },
        'A101',
    );
    const presentation = { label: 'Scoped label' };
    const screen = {
        ...base,
        template: { ...base.template, elements: [{ id: 'layout', presentation }] },
        sharedComponents: [{ id: 'shared.progress', renderer: 'workflow.progress', presentation }],
        commonComponents: [
            {
                id: 'section.test',
                position: 0,
                renderer: 'test',
                children: [
                    {
                        id: 'field.example',
                        name: 'example',
                        label: 'Example',
                        type: 'field' as const,
                        button: { id: 'action.lookup', label: 'Lookup', presentation },
                    },
                ],
                summaryFields: [
                    { id: 'row.example', name: 'example', label: 'Example', presentation },
                ],
            },
        ],
        dynamicComponents: [],
        screenActions: {
            ...base.screenActions,
            NEXT: { ...base.screenActions.NEXT, presentation },
        },
    };
    assert.deepEqual(screenPresentation(screen), {
        'A101.layout': presentation,
        'A101.shared.progress': presentation,
        'A101.action.lookup': presentation,
        'A101.row.example': presentation,
        'A101.action.next': presentation,
    });
});

test('the application process is data shared by the workflow, the entry and the backend export', async () => {
    const { applicationProcess } = await import('#app/processes/application/definition/process.ts');
    const { applyProcessVariants, defineProcessVariant, processScreen } =
        await import('#framework/configuration/index.ts');
    const screens = ['A101', 'A102', 'A103'];
    const { resolveProcess } = await import('#app/configuration/catalogue/process-resolver.ts');
    assert.deepEqual(
        applicationProcess.steps.map(({ stage, screen }) => [stage, screen]),
        [
            ['registration', 'A101'],
            ['confirmation', 'A102'],
            ['completion', 'A103'],
        ],
    );
    assert.equal(applyProcessVariants(applicationProcess, [], screens), applicationProcess);
    assert.equal(
        await resolveProcess(
            { tenantId: 'delta-12', productId: 'life' },
            ['delta', 'delta-12'],
            'application',
        ),
        applicationProcess,
    );
    assert.throws(
        () =>
            applyProcessVariants(
                applicationProcess,
                [defineProcessVariant('application', [{ replace: 'A103', with: 'A102' }])],
                screens,
            ),
        /already uses/,
    );
    assert.throws(() => defineProcessVariant('application', []), /Empty/);
    assert.equal(processScreen(applicationProcess, 'completion'), 'A103');
    const entry = await resolveApplicationEntry({ tenantId: 'alpha', productId: 'life' });
    assert.equal(entry.processDefinition, applicationProcess);
    const properties = readFileSync('backend/generated/configuration.properties', 'utf8');
    assert.match(properties, /^scope\.0\.process\.completion=A103$/m);
});
test('menu and URL segments come from screen metadata', async () => {
    const { screenNavigation, screenForPath } =
        await import('#app/screens/catalogue/identities.ts');
    assert.deepEqual(
        screenNavigation.map((entry) => [entry.screenId, entry.path, entry.permission]),
        [
            ['A104', '', undefined],
            ['A105', 'customers', 'customer:read'],
            ['A101', 'application', 'application:create'],
        ],
    );
    assert.equal(screenForPath([])?.screenId, 'A104');
    assert.equal(screenForPath(['application'])?.layout, 'focused');
    assert.equal(screenForPath(['confirmation']), undefined);
    assert.equal(screenForPath(['customers', 'x']), undefined);
});
/** The flow authored in A101-A103 metadata; the only source of the next-screen lists. */
const commonFlow = {
    A101: { NEXT: [{ to: 'A102' }] },
    A102: { BACK: [{ when: 'submitted', to: 'A103' }, { to: 'A101' }], SUBMIT: [{ to: 'A103' }] },
    A103: { DETAILS: [{ to: 'A102' }] },
};
test('screen actions choose the next screen with ordered rules (ADR-045)', async () => {
    const { chooseDestination } = await import('#app/processes/application/definition/rules.ts');
    const { possibleDestinations } = await import('#framework/configuration/index.ts');
    const { resolveProcessFlow } = await import('#app/configuration/catalogue/flow-resolver.ts');
    const { applicationProcess } = await import('#app/processes/application/definition/process.ts');
    const scope = { tenantId: 'delta-12', productId: 'life' };
    const flow = await resolveProcessFlow(scope, ['delta', 'delta-12'], applicationProcess);
    // No scope changes the flow today, so every scope gets the screens' own next-screen lists.
    assert.deepEqual(flow, commonFlow);
    const facts = { ...scope, model: { payment: 'monthly' } };
    assert.equal(chooseDestination(flow.A101?.NEXT, facts), 'A102');
    assert.equal(chooseDestination(flow.A102?.BACK, { ...facts, receiptId: null }), 'A101');
    assert.equal(chooseDestination(flow.A102?.BACK, { ...facts, receiptId: 'r-1' }), 'A103');
    assert.equal(chooseDestination(flow.A103?.DETAILS, facts), 'A102');
    assert.deepEqual(possibleDestinations(flow.A102?.BACK), ['A101', 'A103']);
    // A rule-based list picks the first match and falls back to its default.
    const branching = [{ when: 'monthlyPayment', to: 'A101' }, { to: 'A102' }];
    assert.equal(chooseDestination(branching, facts), 'A101');
    assert.equal(chooseDestination(branching, { ...scope, model: { payment: 'annual' } }), 'A102');
    assert.throws(() => chooseDestination([{ when: 'unknown', to: 'A102' }], facts), /Unknown/);
    assert.throws(() => chooseDestination([], facts), /no next screen/);
});
test('a scope override replaces one action next-screen list, most specific last', async () => {
    const { mergeScreenFlow } = await import('#app/configuration/catalogue/flow-resolver.ts');
    const actions = {
        NEXT: { handler: 'go', next: [{ to: 'A102' }] },
        CLEAR: { handler: 'clear' },
    };
    const flow = mergeScreenFlow('A101', actions, [
        { apply: { next: { NEXT: [{ when: 'annualPayment', to: 'A101' }, { to: 'A102' }] } } },
        { apply: {} },
        { apply: { next: { NEXT: [{ to: 'A102' }] } } },
    ]);
    assert.deepEqual(flow, { NEXT: [{ to: 'A102' }] });
    assert.ok(Object.isFrozen(flow.NEXT));
    assert.throws(
        () => mergeScreenFlow('A101', actions, [{ apply: { next: { SAVE: [{ to: 'A102' }] } } }]),
        /Unknown screen action/,
    );
});
test('each resolved screen carries only its own next-screen lists (ADR-045)', async () => {
    const { resolveScreenConfiguration } =
        await import('#app/configuration/catalogue/screen-resolver.ts');
    for (const screenId of ['A101', 'A102', 'A103'] as const) {
        const screen = await resolveScreenConfiguration(
            { tenantId: 'delta-12', productId: 'life' },
            screenId,
        );
        assert.deepEqual(screen.next, commonFlow[screenId]);
    }
    const dashboard = await resolveScreenConfiguration(
        { tenantId: 'alpha', productId: 'life' },
        'A104',
    );
    assert.deepEqual(dashboard.next, {});
});

test('the shared process manager works for any registered process (ADR-048)', async () => {
    const { defineProcess, chooseDestination, processScreen, processStage } =
        await import('#framework/configuration/index.ts');
    // A second, made-up process with its own stages, screens and rules needs no shared change.
    const claim = defineProcess({
        definition: {
            id: 'claim',
            steps: [
                { stage: 'intake', screen: 'C201', label: 'Intake' },
                { stage: 'assessment', screen: 'C202', label: 'Assessment' },
            ],
        },
        screens: ['C201', 'C202'],
        variants: {},
        inputStage: 'intake',
        permission: 'claim:create',
        rules: { urgent: (facts) => facts.model?.urgent === true },
        moves: { 'intake.NEXT': ['assessment'] },
    });
    assert.equal(processScreen(claim.definition, 'assessment'), 'C202');
    assert.equal(processStage(claim.definition, 'C201'), 'intake');
    const next = [{ when: 'urgent', to: 'C202' }, { to: 'C201' }];
    const facts = { tenantId: 'alpha', productId: 'life', model: { urgent: true } };
    assert.equal(chooseDestination(next, facts, claim.rules), 'C202');
    assert.throws(
        () => defineProcess({ ...claim, inputStage: 'unknown' as 'intake' }),
        /Unknown input stage/,
    );
    assert.throws(
        () => defineProcess({ ...claim, screens: ['C201'] }),
        /Unregistered claim screen/,
    );
    assert.throws(
        () => defineProcess({ ...claim, moves: { 'intake.NEXT': ['closed' as 'intake'] } }),
        /Unknown stage/,
    );
    // The shared manager, contracts and service never name the application process's own types.
    for (const file of [
        'framework/configuration/process.ts',
        'app/configuration/manager.ts',
        'app/configuration/snapshot.ts',
        'app/configuration/catalogue/flow-resolver.ts',
        'app/data-access/contracts/process.ts',
        'app/portal/src/composition/workflow-action.tsx',
    ])
        assert.doesNotMatch(
            readFileSync(file, 'utf8'),
            /Application(Stage|ScreenId|Process|Input|Transition|Checkpoint)\b|processes\/application/,
            file,
        );
    const services = readFileSync('app/portal/src/api/services.ts', 'utf8');
    assert.doesNotMatch(
        services
            .slice(services.indexOf('async function checkInput'))
            .replace(/export const applicationService[\s\S]*?\n\}\);/, ''),
        /Application|'application'|'registration'/,
    );
});
