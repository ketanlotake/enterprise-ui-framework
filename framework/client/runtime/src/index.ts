// Input: Consumer imports for the client runtime package.
// Flow: Expose the runtime's existing public exports; no independent screen lifecycle.
// Output: Public client runtime API.

import { QueryClient } from '@tanstack/react-query';
/** One query client per mounted workspace; no module-global mutable cache. */
export function createWorkspaceQueryClient() {
    return new QueryClient({
        defaultOptions: {
            queries: { staleTime: 30_000, gcTime: 300_000, retry: false },
            mutations: { retry: false },
        },
    });
}
