// Input: Registered demo users.
// Flow: Render the user options in the sign-in form.
// Output: Demo login page posting to the session endpoint.

import { demoUsers } from '../../src/demo-access';
export default function Login() {
    return (
        <main style={{ maxWidth: 460, margin: '60px auto', padding: 24, fontFamily: 'Arial' }}>
            <h1>Demo sign in</h1>
            <p>Local demonstration only. No real identity verification.</p>
            <form action="/api/session/login" method="post">
                <label htmlFor="user">Demo user </label>
                <select id="user" name="user">
                    {Object.entries(demoUsers).map(([id, user]) => (
                        <option key={id} value={id}>
                            {user.label}
                        </option>
                    ))}
                </select>
                <button type="submit" style={{ marginLeft: 12 }}>
                    Sign in
                </button>
            </form>
        </main>
    );
}
