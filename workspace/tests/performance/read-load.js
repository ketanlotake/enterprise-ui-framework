// Input: Running portal, configured request rate and test scope/session data.
// Flow: Set up authentication and send scoped read traffic; record responses.
// Output: k6 load and rejection metrics.

import http from 'k6/http';
import { check } from 'k6';
import { Rate } from 'k6/metrics';
const base = __ENV.BASE_URL || 'http://localhost:3000';
const rate = Number(__ENV.RPS || 20);
const rejected = new Rate('overload_rejections');
export const options = {
    scenarios: {
        reads: {
            executor: 'constant-arrival-rate',
            rate,
            timeUnit: '1s',
            duration: __ENV.DURATION || '30s',
            preAllocatedVUs: Number(__ENV.VUS || 30),
            maxVUs: Number(__ENV.MAX_VUS || 100),
        },
    },
    thresholds: {
        http_req_failed: ['rate<0.01'],
        http_req_duration: [`p(95)<${Number(__ENV.P95_MS || 500)}`],
        overload_rejections: ['rate<0.01'],
        dropped_iterations: ['count<1'],
    },
};
export function setup() {
    const result = http.post(
        `${base}/api/session/login`,
        { user: 'alice' },
        { headers: { Origin: base }, redirects: 0 },
    );
    if (result.status !== 303 || !result.cookies.demo_session?.[0]?.value)
        throw new Error('Demo login failed');
    return { cookie: result.cookies.demo_session[0].value };
}
const scopes = [
    'alpha/life',
    'beta/health',
    'gamma/life',
    'delta-12/life',
    'delta-13/health',
    'delta-20/health',
];
export default function (data) {
    const scope = __ENV.HOT_SCOPE || scopes[(__VU + __ITER) % scopes.length];
    const result = http.get(`${base}/api/${scope}/customers`, {
        cookies: { demo_session: data.cookie },
        tags: { name: 'customers', scope },
    });
    rejected.add(result.status === 429 || result.status === 503);
    check(result, { 'read succeeds': (r) => r.status === 200 });
}
