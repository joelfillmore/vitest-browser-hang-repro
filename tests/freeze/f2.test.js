import { test, expect } from 'vitest';

test('file 2 keeps the run busy', async () => {
    await new Promise(resolve => setTimeout(resolve, 3000));
    expect(2).toBe(2);
});
