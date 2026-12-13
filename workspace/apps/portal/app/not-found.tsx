// Input: Next.js not-found state.
// Flow: Render the existing not-found content.
// Output: Not-found page.

export default function NotFound() {
    return (
        <main style={{ padding: 32 }}>
            <h1>Workspace unavailable</h1>
            <p>This screen does not exist or you do not have access.</p>
            <a href="/select">Select workspace</a>
        </main>
    );
}
