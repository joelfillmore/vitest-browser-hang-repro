import { test, expect } from 'vitest';

test('bystander file 2', async () => {
    await new Promise(resolve => setTimeout(resolve, 400));
    expect(2).toBe(2);
});
