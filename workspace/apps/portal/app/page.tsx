// Input: Request for the portal root route.
// Flow: Redirect to the existing workspace selection route.
// Output: Navigation redirect.

import { redirect } from 'next/navigation';
export default function Home() {
    redirect('/select');
}
