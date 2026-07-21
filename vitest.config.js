import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

// a virtual module hiding a real dependency: vite's initial dep scan (esbuild)
// cannot traverse virtual modules, so lodash-es is missing from the first
// optimize pass and gets discovered mid-run (tests/reload)
const virtualDep = {
    name: 'virtual-dep',
    resolveId(id) {
        if (id === 'virtual:dep') return '\0virtual:dep';
    },
    load(id) {
        if (id === '\0virtual:dep') return `export { chunk } from 'lodash-es';`;
    },
};

export default defineConfig({
    plugins: [virtualDep],
    test: {
        testTimeout: 10_000,
        browser: {
            enabled: true,
            provider: playwright({}),
            headless: true,
            instances: [{ browser: 'chromium' }],
        },
    },
});
