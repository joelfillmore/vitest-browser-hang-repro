import { test, expect } from 'vitest';

test('file 6 keeps the run busy', async () => {
    await new Promise(resolve => setTimeout(resolve, 3000));
    expect(6).toBe(6);
});
