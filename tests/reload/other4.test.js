import { test, expect } from 'vitest';

test('bystander file 4', async () => {
    await new Promise(resolve => setTimeout(resolve, 400));
    expect(4).toBe(4);
});
