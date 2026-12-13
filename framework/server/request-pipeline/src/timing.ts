// Input: Clock or named server stage and work callback.
// Flow: Measure durations around work and collect stage timings.
// Output: Timing header or unchanged result from measured work.

/** Request-local timings: never store identifiers, request bodies or customer data. */
export function createTimings(now: () => number = () => performance.now()) {
    const started = now(),
        stages = new Map<string, number>();
    const record = (name: string, start: number) =>
        stages.set(name, (stages.get(name) ?? 0) + Math.max(0, now() - start));
    return {
        async measure<T>(name: string, work: () => Promise<T>): Promise<T> {
            const start = now();
            try {
                return await work();
            } finally {
                record(name, start);
            }
        },
        measureSync<T>(name: string, work: () => T): T {
            const start = now();
            try {
                return work();
            } finally {
                record(name, start);
            }
        },
        snapshot() {
            return Object.freeze(Object.fromEntries(stages));
        },
        header() {
            return [
                'app;dur=' + Math.max(0, now() - started).toFixed(1),
                ...Array.from(stages, ([name, ms]) => name + ';dur=' + ms.toFixed(1)),
            ].join(', ');
        },
    };
}
/** Opt-in SSR stage logging; labels must be fixed developer-owned strings. */
export async function measureServerStage<T>(stage: string, work: () => Promise<T>): Promise<T> {
    if (process.env.PERF_LOG !== 'true') return work();
    const start = performance.now();
    try {
        return await work();
    } finally {
        console.info('[ui-perf]', stage, (performance.now() - start).toFixed(1) + 'ms');
    }
}
export function measureServerStageSync<T>(stage: string, work: () => T): T {
    if (process.env.PERF_LOG !== 'true') return work();
    const start = performance.now();
    try {
        return work();
    } finally {
        console.info('[ui-perf]', stage, (performance.now() - start).toFixed(1) + 'ms');
    }
}
