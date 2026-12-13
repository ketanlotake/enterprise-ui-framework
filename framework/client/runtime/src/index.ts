import { QueryClient } from '@tanstack/react-query';
/** Mounted workspace operation state only; discard inactive results immediately. */
export function createWorkspaceQueryClient() {
    return new QueryClient({
        defaultOptions: {
            queries: { staleTime: 0, gcTime: 0, retry: false },
            mutations: { retry: false, gcTime: 0 },
        },
    });
}
