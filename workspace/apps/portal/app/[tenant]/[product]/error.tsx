'use client';
// Input: Scoped route error boundary props.
// Flow: Render the error UI with its recovery callback.
// Output: Error fallback and retry control.

import { ErrorState } from '@company/screen-templates';
export default function ErrorBoundary({ reset }: { error: Error; reset: () => void }) {
    return (
        <>
            <ErrorState message="The workspace could not be loaded." />
            <button onClick={reset}>Retry</button>
        </>
    );
}
