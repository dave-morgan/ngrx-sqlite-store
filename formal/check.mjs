import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const version = '1.7.4';
const digest = '936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88';
const cache = resolve('.tmp/formal-pipeline');
await mkdir(cache, { recursive: true });
const jar = resolve(cache, `tla2tools-${version}.jar`);
const checkJar = (bytes) => {
  if (createHash('sha256').update(bytes).digest('hex') !== digest)
    throw new Error(`TLC checksum mismatch for ${jar}`);
};
try {
  checkJar(await readFile(jar));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  const url = `https://github.com/tlaplus/tlaplus/releases/download/v${version}/tla2tools.jar`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Cannot download TLC: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  checkJar(bytes);
  await writeFile(jar, bytes, { flag: 'wx' });
}

const cwd = await mkdtemp(resolve(cache, 'run-'));
console.log('Artifacts:', cwd);
async function check(name) {
  for (const extension of ['tla', 'cfg']) {
    const file = name + '.' + extension;
    await writeFile(resolve(cwd, file), await readFile('formal/' + file));
  }
  const result = spawnSync(
    'java',
    [
      '-XX:+UseParallelGC',
      '-cp',
      jar,
      'tlc2.TLC',
      // TLC's default directory name only resolves to seconds. Two fast
      // models can start in the same second within this verification run.
      '-metadir',
      resolve(cwd, 'states-' + name),
      '-workers',
      '1',
      '-fp',
      '0',
      name,
    ],
    { cwd, encoding: 'utf8' },
  );
  if (result.error) throw result.error;
  const output = result.stdout + result.stderr;
  const log = resolve(cwd, name + '.log');
  await writeFile(log, output);
  if (result.status !== 0) {
    console.error(output.slice(Math.max(0, output.indexOf('Error:'))));
    process.exitCode = 1;
  } else {
    console.log(name, output.match(/.*distinct states found.*/)?.[0]);
  }
}

for (const model of ['WritePipeline', 'Dispatch', 'Recovery']) await check(model);

const outfile = resolve(cwd, 'replay.mjs');
await build({
  entryPoints: ['formal/replay.mjs'],
  outfile,
  bundle: true,
  platform: 'node',
  packages: 'external',
  format: 'esm',
  tsconfig: 'tsconfig.json',
});
const { replay } = await import(pathToFileURL(outfile));
const peak = await replay();
const limit = 2; // ADR-0066, independent of the model and the implementation.
if (peak > limit) {
  console.error(`StorageEngine issued ${peak} unresolved batches. ADR-0066 allows ${limit}.`);
  process.exitCode = 1;
}
