// Input: Portal build and runtime configuration requirements.
// Flow: Declare the existing Next.js options.
// Output: Next.js application configuration.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
export default {
    reactStrictMode: true,
    poweredByHeader: false,
    turbopack: { root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..') },
};
