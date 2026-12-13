// Input: A102 local screen identifier and confirmation key.
// Flow: Declare the screen identity; catalogue assembly derives shared references.
// Output: Typed local identity descriptor.

export const identity = {
    id: 'A102',
    key: 'confirmation',
    name: 'Confirmation',
    folder: 'A102-confirmation',
} as const;
