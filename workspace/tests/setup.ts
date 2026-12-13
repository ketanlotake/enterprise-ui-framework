// Input: Vitest test environment.
// Flow: Load shared test setup and matchers.
// Output: Configured test environment.

import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
afterEach(cleanup);
