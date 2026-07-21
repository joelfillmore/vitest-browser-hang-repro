import { test, expect } from 'vitest';

test('file 4 keeps the run busy', async () => {
    await new Promise(resolve => setTimeout(resolve, 3000));
    expect(4).toBe(4);
});
