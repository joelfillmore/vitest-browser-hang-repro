import { test, expect } from 'vitest';

test('file 5 keeps the run busy', async () => {
    await new Promise(resolve => setTimeout(resolve, 3000));
    expect(5).toBe(5);
});
