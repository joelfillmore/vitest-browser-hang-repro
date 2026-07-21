import { test, expect } from 'vitest';

test('file 3 keeps the run busy', async () => {
    await new Promise(resolve => setTimeout(resolve, 3000));
    expect(3).toBe(3);
});
