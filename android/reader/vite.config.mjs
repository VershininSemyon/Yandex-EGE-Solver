import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(new URL('../../frontend/package.json', import.meta.url));
const packages = ['katex/contrib/auto-render', 'react/jsx-runtime', 'react', 'react-dom/client', 'react-markdown', 'rehype-katex', 'rehype-raw', 'remark-breaks', 'remark-gfm', 'remark-math'];
export default {
    resolve: { alias: packages.map(name => ({ find: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), replacement: require.resolve(name) })) },
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
        outDir: fileURLToPath(new URL('../app/src/main/assets/reader', import.meta.url)), emptyOutDir: true,
        lib: { entry: fileURLToPath(new URL('./reader.jsx', import.meta.url)), formats: ['iife'], name: 'EgeReader', fileName: () => 'reader.js', cssFileName: 'reader' },
        assetsInlineLimit: 0,
    },
};
