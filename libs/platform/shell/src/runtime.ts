import { QueryClient } from '@tanstack/react-query';
import { createStore } from 'zustand';
/** One factory call per mounted workspace; no module-global mutable cache. */
export function createWorkspaceRuntime() {
    const query = new QueryClient({ defaultOptions: {
        queries: { staleTime: 30_000, retry: 1 }, mutations: { retry: false }
    } });
    const ui = createStore<{ navOpen: boolean; toggle: () => void }>(set => ({
        navOpen: true, toggle: () => set(s => ({ navOpen: !s.navOpen }))
    }));
    return Object.freeze({ query, ui });
}
