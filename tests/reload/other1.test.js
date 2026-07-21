import { test, expect } from 'vitest';

test('bystander file 1', async () => {
    await new Promise(resolve => setTimeout(resolve, 400));
    expect(1).toBe(1);
});
