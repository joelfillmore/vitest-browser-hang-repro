import { test, expect } from 'vitest';

test('bystander file 3', async () => {
    await new Promise(resolve => setTimeout(resolve, 400));
    expect(3).toBe(3);
});
