import { test, expect } from 'vitest';

test('file 1 keeps the run busy', async () => {
    await new Promise(resolve => setTimeout(resolve, 3000));
    expect(1).toBe(1);
});
