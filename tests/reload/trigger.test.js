import { test, expect } from 'vitest';

test('mid-run dep discovery reloads the tester', async () => {
    // pulls in lodash-es, which the initial dep scan missed (it hides behind
    // a virtual module) -> "new dependencies optimized ... reloading" -> the
    // tester iframe reloads while this file is executing
    const { chunk } = await import('virtual:dep');
    expect(chunk([1, 2, 3, 4], 2)).toEqual([[1, 2], [3, 4]]);
    await new Promise(resolve => setTimeout(resolve, 2000));
});
