// Input: Repository formatting requirements and file types.
// Flow: Declare shared formatting options and JSON/YAML overrides.
// Output: Prettier configuration object.

/** @type {import('prettier').Config} */
export default {
    printWidth: 100,
    tabWidth: 4,
    useTabs: false,
    semi: true,
    singleQuote: true,
    trailingComma: 'all',
    bracketSpacing: true,
    arrowParens: 'always',
    endOfLine: 'lf',
    overrides: [
        {
            files: ['*.json', '*.yaml', '*.yml'],
            options: { tabWidth: 2 },
        },
    ],
};
