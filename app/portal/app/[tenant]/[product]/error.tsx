'use client';
import { ErrorState } from '#app/templates/index.tsx';
export default function ErrorBoundary({ reset }: { error: Error; reset: () => void }) {
    return (
        <>
            <ErrorState message="The workspace could not be loaded." />
            <button onClick={reset}>Retry</button>
        </>
    );
}
