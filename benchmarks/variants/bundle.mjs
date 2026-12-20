import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));
/** Embeds Prisma's query compiler, which its edge client imports as a compiled module. */
const prismaWasm = { name: 'prisma-wasm', setup(b) {
  b.onResolve({ filter: /\.wasm\?module$/ }, () => ({ path: here('generated/internal/query_compiler_fast_bg.wasm'), namespace: 'wasm-module' }));
  b.onLoad({ filter: /.*/, namespace: 'wasm-module' }, ({ path }) => ({ contents: `
    const bytes = Uint8Array.from(atob('${readFileSync(path).toString('base64')}'), (c) => c.charCodeAt(0));
    export default new WebAssembly.Module(bytes);` }));
} };
/** One bundle per variant and page, so memory never includes another variant's library. */
export async function bundle(arm, page, options = {}) {
  const adapter = ['classic', 'sqlite'].includes(arm) ? 'none' : arm;
  const result = await build({
    entryPoints: [here(`${page}.mjs`)], write: false, bundle: true, minify: true, metafile: true, logLevel: 'error',
    globalName: 'variant', platform: 'browser', format: 'iife', target: 'chrome120',
    alias: { '@store/entity': '@ngrx/entity', '@store': '@ngrx/store', 'variant-adapter': here(`adapters/${adapter}.mjs`) },
    plugins: [prismaWasm],
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
    define: { ngDevMode: 'false', 'process.env.NODE_ENV': '"production"', ARM: JSON.stringify(arm) },
    ...options,
  });
  return { source: result.outputFiles[0].text, inputs: Object.keys(result.metafile.inputs).map((f) => relative('.', f).replaceAll('\\', '/')) };
}
