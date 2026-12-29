// Builds dist/report.html (one page, nothing outside it) and dist/tattle.cjs (the app, with the script and the page inside).
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const font = (f: string) => `data:font/woff2;base64,${readFileSync(new URL(`../fonts/${f}.woff2`, import.meta.url)).toString('base64')}`;
const root = new URL('..', import.meta.url), dir = decodeURIComponent(root.pathname).replace(/^\/(\w:)/, '$1');
mkdirSync(new URL('dist', root), { recursive: true });

// Not minified: you should be able to read what you run.
const page = await build({ absWorkingDir: dir, entryPoints: ['src/report/main.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8' });
const css = read('src/report/style.css').replace(/url\(([\w-]+-latin)\)/g, (_, f: string) => `url(${font(f)})`);
const html = read('src/report/index.html').replace('/*STYLE*/', () => css).replace('/*SCRIPT*/', () => page.outputFiles[0]!.text);
writeFileSync(new URL('dist/report.html', root), html);

const { version } = JSON.parse(read('package.json'));
await build({
  absWorkingDir: dir, entryPoints: ['src/cli.ts'], outfile: 'dist/tattle.cjs', bundle: true, platform: 'node', format: 'cjs', target: 'node20', charset: 'utf8',
  banner: { js: '#!/usr/bin/env node' }, loader: { '.ps1': 'text', '.html': 'text' }, define: { VERSION: JSON.stringify(version) },
});
console.log('Built dist/report.html and dist/tattle.cjs');
