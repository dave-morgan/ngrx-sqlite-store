import { build } from 'esbuild';
import { resolve } from 'node:path';

export async function bundle() {
  const result = await build({
    entryPoints:['benchmarks/persistence/page.mjs'], write:false, bundle:true,
    globalName:'comparison', platform:'browser', format:'iife', target:'chrome120',
    alias:{'@store/entity':'@ngrx/entity','@store':'@ngrx/store'},
    tsconfigRaw:{compilerOptions:{experimentalDecorators:true}},
    minify:true, define:{ngDevMode:'false','process.env.NODE_ENV':'"production"'},
    metafile:true,
  });
  return { source: result.outputFiles[0].text, inputs:Object.keys(result.metafile.inputs).map(f => resolve(f)) };
}
