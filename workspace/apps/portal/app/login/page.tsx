import { Button, NativeSelect } from '@mui/material';
import { demoUsers } from '../../src/access/demo-access';
export default function SignInPage() {
    return (
        <main style={{ maxWidth: 460, margin: '60px auto', padding: 24 }}>
            <h1>Demo sign in</h1>
            <p>Local demonstration only. No real identity verification.</p>
            <form action="/api/session/login" method="post">
                <label htmlFor="user">Demo user </label>
                <NativeSelect inputProps={{ id: 'user', name: 'user' }}>
                    {Object.entries(demoUsers).map(([id, user]) => (
                        <option key={id} value={id}>
                            {user.label}
                        </option>
                    ))}
                </NativeSelect>
                <Button type="submit" variant="contained" sx={{ ml: 1.5 }}>
                    Sign in
                </Button>
            </form>
        </main>
    );
}
